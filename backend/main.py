import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import FastAPI, File, UploadFile, BackgroundTasks, HTTPException, Request, Depends, Query, Response
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pathlib import Path
import uuid, cv2, traceback

from backend.database import (
    init_db, create_user, authenticate_user, create_auth_session,
    get_user_from_token, revoke_auth_session, get_user_db_path, set_request_user,
    create_session, update_session, add_detection,
    get_session, get_session_detections, get_all_sessions,
    get_all_alerts, get_stats, delete_alert, delete_session,
    get_setting, set_setting
)
from backend.storage import (
    upload_input_video,
    download_video_from_uri,
    upload_result_thumbnail,
    download_result_thumbnail,
    parse_supabase_uri,
)

BASE_DIR    = Path(__file__).parent.parent
MODELS_DIR  = BASE_DIR / "models"
UPLOADS_DIR = BASE_DIR / "uploads"
RESULTS_DIR = BASE_DIR / "results"
DIST_DIR    = BASE_DIR / "frontend" / "dist"

for d in [MODELS_DIR, UPLOADS_DIR, RESULTS_DIR]:
    d.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="VisionGuard API", version="2.0.0")
cors_env = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
allow_origins = [o.strip() for o in cors_env.split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=allow_origins, allow_methods=["*"], allow_headers=["*"])
init_db()
auth_scheme = HTTPBearer(auto_error=False)

model = None


def require_user(credentials: HTTPAuthorizationCredentials = Depends(auth_scheme)):
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(401, "Authentication required")
    user = get_user_from_token(credentials.credentials)
    if not user:
        raise HTTPException(401, "Invalid or expired token")
    set_request_user(user["id"])
    db_path = get_user_db_path(user["id"])
    return {**user, "db_path": db_path}

def load_yolo():
    global model
    mp = MODELS_DIR / "best.pt"
    if mp.exists():
        try:
            import torch
            from ultralytics import YOLO
            original_torch_load = torch.load

            def compat_torch_load(*args, **kwargs):
                # Local project checkpoints must still load on PyTorch 2.6+, which changed the default.
                kwargs.setdefault("weights_only", False)
                return original_torch_load(*args, **kwargs)

            torch.load = compat_torch_load
            try:
                model = YOLO(str(mp))
            finally:
                torch.load = original_torch_load
            print(f"[VisionGuard] Model loaded — {len(model.names)} classes")
        except Exception as e:
            model = None
            print(f"[VisionGuard] Model error: {e}")
    else:
        model = None
        print(f"[VisionGuard] Model not found at {mp}")

load_yolo()

def process_video(session_id, video_path, db_path, user_id):
    set_request_user(user_id)
    if model is None:
        update_session(session_id, db_path, status="error"); return
    update_session(session_id, db_path, status="processing")
    tmp_video_path = None
    try:
        bucket, _ = parse_supabase_uri(video_path)
        if not bucket:
            update_session(session_id, db_path, status="error"); return
        conf_thresh = float(get_setting("confidence", db_path, "0.25"))
        target_fps  = int(get_setting("frame_skip", db_path, "5"))
        video_bytes = download_video_from_uri(video_path)
        tmp_video_path = UPLOADS_DIR / f"tmp_{uuid.uuid4()}.mp4"
        with open(tmp_video_path, "wb") as tmp_f:
            tmp_f.write(video_bytes)
        cap = cv2.VideoCapture(str(tmp_video_path))
        if not cap.isOpened():
            update_session(session_id, db_path, status="error"); return
        src_fps    = cap.get(cv2.CAP_PROP_FPS) or 25
        frame_skip = max(1, int(src_fps / target_fps))
        frame_num = det_count = 0
        while cap.isOpened():
            ret, frame = cap.read()
            if not ret: break
            if frame_num % frame_skip == 0:
                results = model(frame, conf=conf_thresh, verbose=False)
                if results and len(results[0].boxes):
                    result = results[0]
                    annotated = result.plot()
                    thumb_name = f"frame_{frame_num:07d}.jpg"
                    small = cv2.resize(annotated, (320, 180))
                    ok, encoded = cv2.imencode(".jpg", small, [cv2.IMWRITE_JPEG_QUALITY, 75])
                    if not ok:
                        frame_num += 1
                        continue
                    upload_result_thumbnail(user_id, session_id, thumb_name, encoded.tobytes())
                    for box in result.boxes:
                        cls_id   = int(box.cls[0])
                        cls_name = model.names.get(cls_id, f"class_{cls_id}")
                        conf_val = float(box.conf[0])
                        x1,y1,x2,y2 = box.xyxy[0].tolist()
                        add_detection(session_id, frame_num, cls_name, conf_val, x1,y1,x2,y2,
                                      frame_num/src_fps, db_path, f"/results/{user_id}/{session_id}/{thumb_name}")
                        det_count += 1
            frame_num += 1
        cap.release()
        update_session(session_id, db_path, status="completed", total_frames=frame_num, total_detections=det_count)
    except Exception:
        traceback.print_exc()
        update_session(session_id, db_path, status="error")
    finally:
        if tmp_video_path and tmp_video_path.exists():
            try:
                tmp_video_path.unlink()
            except Exception:
                pass


@app.post("/api/auth/register")
async def auth_register(request: Request):
    data = await request.json()
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""
    user = create_user(username, password)
    if not user:
        raise HTTPException(400, "Username unavailable or invalid credentials")
    token = create_auth_session(user["id"])
    return {"token": token, "user": user}


@app.post("/api/auth/login")
async def auth_login(request: Request):
    data = await request.json()
    user = authenticate_user(data.get("username"), data.get("password"))
    if not user:
        raise HTTPException(401, "Invalid username or password")
    token = create_auth_session(user["id"])
    return {"token": token, "user": user}


@app.get("/api/auth/me")
def auth_me(user=Depends(require_user)):
    return {"user": {"id": user["id"], "username": user["username"]}}


@app.post("/api/auth/logout")
def auth_logout(credentials: HTTPAuthorizationCredentials = Depends(auth_scheme)):
    if credentials and credentials.scheme.lower() == "bearer":
        revoke_auth_session(credentials.credentials)
    return {"success": True}

@app.get("/api/health")
def health():
    return {"status":"ok","model_loaded":model is not None,"model_classes":list(model.names.values()) if model else []}

@app.post("/api/upload")
async def upload_video(file: UploadFile = File(...), user=Depends(require_user)):
    ext = Path(file.filename).suffix.lower()
    if ext not in {".mp4",".avi",".mov",".mkv",".webm",".flv"}:
        raise HTTPException(400,"Unsupported video format")
    data = await file.read()
    if not data:
        raise HTTPException(400, "Uploaded file is empty")
    storage_uri = upload_input_video(user["id"], ext, data, file.content_type)
    return {
        "file_id": str(uuid.uuid4()),
        "filename": file.filename,
        "path": storage_uri,
        "size_mb": round(len(data)/1048576, 2),
    }

@app.post("/api/detect")
async def start_detection(request: Request, bg: BackgroundTasks, user=Depends(require_user)):
    data = await request.json()
    video_path = data.get("video_path","")
    video_name = data.get("filename","unknown.mp4")
    if not video_path or not video_path.startswith("supabase://"):
        raise HTTPException(400,"Video must be uploaded to Supabase Storage first")
    if model is None:
        raise HTTPException(503,"Model not loaded — place best.pt in models/ and restart")
    db_path = user["db_path"]
    sid = create_session(video_name=video_name, video_path=video_path, db_path=db_path)
    bg.add_task(process_video, sid, video_path, db_path, user["id"])
    return {"session_id":sid,"status":"processing"}

@app.get("/api/sessions/{session_id}/status")
def session_status(session_id: int, user=Depends(require_user)):
    s = get_session(session_id, user["db_path"])
    if not s: raise HTTPException(404,"Not found")
    return s

@app.get("/api/sessions/{session_id}/detections")
def session_detections(session_id: int, user=Depends(require_user)):
    return {"detections": get_session_detections(session_id, user["db_path"])}

@app.get("/api/history")
def history(user=Depends(require_user)):
    return {"sessions": get_all_sessions(user["db_path"])}

@app.delete("/api/history/{session_id}")
def remove_session(session_id: int, user=Depends(require_user)):
    delete_session(session_id, user["db_path"]); return {"success":True}

@app.get("/api/alerts")
def alerts(user=Depends(require_user)):
    return {"alerts": get_all_alerts(user["db_path"])}

@app.delete("/api/alerts/{alert_id}")
def remove_alert(alert_id: int, user=Depends(require_user)):
    delete_alert(alert_id, user["db_path"]); return {"success":True}

@app.get("/api/stats")
def stats(user=Depends(require_user)):
    return get_stats(user["db_path"])

@app.get("/api/settings")
def get_settings(user=Depends(require_user)):
    db_path = user["db_path"]
    return {"confidence":float(get_setting("confidence", db_path, "0.25")),"frame_skip":int(get_setting("frame_skip", db_path, "5")),"alert_sound":get_setting("alert_sound", db_path, "true")=="true"}

@app.post("/api/settings")
async def save_settings(request: Request, user=Depends(require_user)):
    data = await request.json()
    db_path = user["db_path"]
    if "confidence" in data: set_setting("confidence",str(data["confidence"]), db_path)
    if "frame_skip"  in data: set_setting("frame_skip",str(data["frame_skip"]), db_path)
    if "alert_sound" in data: set_setting("alert_sound","true" if data["alert_sound"] else "false", db_path)
    return {"success":True}

@app.get("/api/reload-model")
def reload_model(user=Depends(require_user)):
    load_yolo(); return {"success":True,"model_loaded":model is not None}

@app.get("/results/{user_id}/{session_id}/{filename}")
def serve_result(
    user_id: int,
    session_id: int,
    filename: str,
    token: str | None = Query(default=None),
    credentials: HTTPAuthorizationCredentials = Depends(auth_scheme),
):
    bearer = credentials.credentials if (credentials and credentials.scheme.lower() == "bearer") else None
    auth_token = bearer or token
    if not auth_token:
        raise HTTPException(401, "Authentication required")
    user = get_user_from_token(auth_token)
    if not user:
        raise HTTPException(401, "Invalid or expired token")
    if user["id"] != user_id:
        raise HTTPException(403, "Forbidden")
    set_request_user(user["id"])
    if not get_session(session_id, get_user_db_path(user["id"])):
        raise HTTPException(404, "Session not found")
    try:
        data = download_result_thumbnail(user_id, session_id, filename)
    except Exception:
        raise HTTPException(404, "Result not found")
    return Response(content=data, media_type="image/jpeg")

if DIST_DIR.exists():
    app.mount("/assets", StaticFiles(directory=str(DIST_DIR/"assets")), name="assets")
    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        idx = DIST_DIR / "index.html"
        if not idx.exists(): return JSONResponse({"error":"Frontend not built"},404)
        return FileResponse(idx)
else:
    @app.get("/")
    def no_build():
        return JSONResponse({"message":"Run: cd frontend && npm install && npm run build, then restart python run.py"})
