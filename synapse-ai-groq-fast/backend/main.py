from dotenv import load_dotenv
from pathlib import Path
import os

BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env")

from image_service import router as image_router
if os.getenv("GROQ_API_KEY"):
    os.environ.setdefault("LLM_API_KEY",os.environ["GROQ_API_KEY"])
    os.environ.setdefault("LLM_BASE_URL","https://api.groq.com/openai/v1")
    os.environ.setdefault("LLM_MODEL",os.getenv("GROQ_MODEL","llama-3.3-70b-versatile"))
import os, sqlite3, hashlib, secrets, time, hmac, base64, json
from pathlib import Path
from fastapi import FastAPI, HTTPException, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from fastapi.staticfiles import StaticFiles
import logging

logging.basicConfig(
    level=logging.INFO,
    format=(
        "%(asctime)s | "
        "%(levelname)s | "
        "%(name)s | "
        "%(message)s"
    )
)

logging.getLogger("httpx").setLevel(
    logging.WARNING
)
ROOT=Path(os.getenv('DATA_DIR','data')); ROOT.mkdir(parents=True,exist_ok=True)
DB=ROOT/'synapse.db'
def db():
    c=sqlite3.connect(DB); c.row_factory=sqlite3.Row; return c
with db() as c:
    c.executescript('CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,name TEXT,password TEXT); CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,user_id INTEGER,expires INTEGER);')
key = os.getenv("JWT_SECRET")

if not key:
    raise RuntimeError(
        "JWT_SECRET is missing from backend/.env"
    )
app=FastAPI(title='Synapse AI')
app.add_middleware(CORSMiddleware,allow_origins=['http://localhost:5173'],allow_methods=['*'],allow_headers=['*'])
class Credentials(BaseModel):
    email:str=Field(min_length=3,max_length=254)
    password:str=Field(min_length=8,max_length=128)
    name:str=Field(default='',max_length=80)
def digest(password,salt): return hashlib.pbkdf2_hmac('sha256',password.encode(),bytes.fromhex(salt),600000).hex()
def b64(x): return base64.urlsafe_b64encode(x).decode().rstrip('=')
def token(uid):
    sid=secrets.token_hex(24); exp=int(time.time())+86400
    with db() as c: c.execute('INSERT INTO sessions VALUES(?,?,?)',(sid,uid,exp))
    msg=b64(b'{"alg":"HS256","typ":"JWT"}')+'.'+b64(json.dumps({'sub':uid,'jti':sid,'exp':exp}).encode())
    return msg+'.'+b64(hmac.digest(key.encode(),msg.encode(),'sha256'))
def auth(request:Request):
    try:
        t=request.headers['authorization'].split(' ')[1]; a,b,s=t.split('.'); 
        if not hmac.compare_digest(s,b64(hmac.digest(key.encode(),(a+'.'+b).encode(),'sha256'))): raise ValueError()
        p=json.loads(base64.urlsafe_b64decode(b+'='*(-len(b)%4)))
        with db() as c: u=c.execute('SELECT users.id,email,name FROM users JOIN sessions ON users.id=sessions.user_id WHERE sessions.id=? AND users.id=? AND expires>?',(p['jti'],p['sub'],time.time())).fetchone()
        if not u: raise ValueError()
        return dict(u),p['jti']
    except Exception: raise HTTPException(401,'Please sign in')
@app.get('/health')
def health(): return {'status':'ok'}
@app.get('/health/ready')
def ready():
    with db() as c: c.execute('SELECT 1')
    return {'status':'ready'}
@app.post('/api/auth/register')
def register(x:Credentials):
    email=x.email.strip().lower()
    if '@' not in email or not x.name.strip(): raise HTTPException(422,'Enter a name and valid email')
    salt=secrets.token_hex(16)
    try:
        with db() as c: uid=c.execute('INSERT INTO users(email,name,password) VALUES(?,?,?)',(email,x.name.strip(),salt+':'+digest(x.password,salt))).lastrowid
    except sqlite3.IntegrityError: raise HTTPException(409,'Email already registered')
    return {'token':token(uid)}
@app.post('/api/auth/login')
def login(x:Credentials):
    with db() as c: u=c.execute('SELECT * FROM users WHERE email=?',(x.email.strip().lower(),)).fetchone()
    if not u: raise HTTPException(401,'Invalid credentials')
    salt,pw=u['password'].split(':')
    if not hmac.compare_digest(pw,digest(x.password,salt)): raise HTTPException(401,'Invalid credentials')
    return {'token':token(u['id'])}
@app.get('/api/auth/me')
def me(a=Depends(auth)): return a[0]
@app.post('/api/auth/logout')
def logout(a=Depends(auth)):
    with db() as c: c.execute('DELETE FROM sessions WHERE id=?',(a[1],))
    return {'ok':True}
from learning import router

# Existing learning routes
app.include_router(router(auth, db, ROOT))

# Educational image search routes
app.include_router(
    image_router,
    prefix="/api",
    dependencies=[Depends(auth)]
)

# Serve frontend
static = Path(__file__).parent / 'static'

if static.exists():
    app.mount(
        '/',
        StaticFiles(directory=static, html=True),
        name='frontend'
    )
