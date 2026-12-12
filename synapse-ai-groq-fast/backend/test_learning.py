from learning import retrieve,materials
from fastapi.testclient import TestClient
from main import app,db
import uuid,json

def test_retrieval():
    chunks=[{'text':'Gradient descent updates weights','start':10,'end':15,'type':'transcript'},{'text':'Bananas are yellow','start':20,'end':25,'type':'transcript'}]
    assert retrieve('gradient',chunks)==chunks[:1]
    assert retrieve('spaceship',chunks)==[]
    assert materials(chunks)['cards'][0]['start']==10

def test_learning_permissions_and_quiz():
    client=TestClient(app); headers=[]
    for _ in range(2):
        t=client.post('/api/auth/register',json={'email':uuid.uuid4().hex+'@example.com','name':'Test','password':'password123'}).json()['token']; headers.append({'Authorization':'Bearer '+t})
    uid=client.get('/api/auth/me',headers=headers[0]).json()['id']; vid=uuid.uuid4().hex
    with db() as c: c.execute('INSERT INTO videos(id,owner,title,path,status,progress,message,content) VALUES(?,?,?,?,?,?,?,?)',(vid,uid,'Test','unused','READY',100,'Ready',json.dumps([{'text':'Gradient gradient updates weights','start':10,'end':15,'type':'transcript'}])))
    assert client.get('/api/videos/'+vid,headers=headers[1]).status_code==404
    assert client.post('/api/videos/'+vid+'/chat',headers=headers[0],json={'question':'gradient'}).json()['sources'][0]['start']==10
    assert client.post('/api/videos/'+vid+'/quiz',headers=headers[0],json={'card':0,'answer':'gradient'}).json()['correct']
    assert client.post('/api/videos/'+vid+'/review',headers=headers[0],json={'card':0,'rating':2}).json()['interval']==1
    assert client.get('/api/analytics',headers=headers[0]).json()['xp']==10

def test_metrics():
    from advanced import metrics
    m=metrics([2,1,3],[1,2]); assert m['recall']==1 and m['mrr']==1 and m['ndcg']==1
