from fastapi.testclient import TestClient
from main import app
import uuid

def test_auth():
    c=TestClient(app); data={'email':str(uuid.uuid4())+'@example.com','name':'Test','password':'strong-password'}
    assert c.get('/api/videos').status_code==401
    assert c.post('/api/auth/register',json=data).status_code==200
    assert c.post('/api/auth/register',json=data).status_code==409
    assert c.post('/api/auth/login',json={**data,'password':'wrong-password'}).status_code==401
    t=c.post('/api/auth/login',json=data).json()['token']; h={'Authorization':'Bearer '+t}
    assert c.get('/api/auth/me',headers=h).json()['name']=='Test'
    assert len(c.get('/api/videos',headers=h).json())==3
    assert c.post('/api/auth/logout',headers=h).status_code==200
    assert c.get('/api/auth/me',headers=h).status_code==401

def test_health():
    assert TestClient(app).get('/health/ready').status_code==200
