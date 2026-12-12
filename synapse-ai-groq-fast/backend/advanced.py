"""Optional neural retrieval, persistent vector indexing and evaluation."""
import os, logging, uuid, re
from functools import lru_cache
from time import perf_counter

@lru_cache(maxsize=1)
def encoder():
    from sentence_transformers import SentenceTransformer
    return SentenceTransformer(os.getenv('EMBEDDING_MODEL','sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2'))

@lru_cache(maxsize=1)
def cross_encoder():
    from sentence_transformers import CrossEncoder
    return CrossEncoder(os.getenv('RERANK_MODEL','cross-encoder/mmarco-mMiniLMv2-L12-H384-v1'))

def client():
    from qdrant_client import QdrantClient
    return QdrantClient(url=os.environ['QDRANT_URL'],timeout=30)

def collection(vid): return 'video_'+vid

def index(vid,chunks):
    if not os.getenv('QDRANT_URL') or not chunks: return
    from qdrant_client.models import Distance,VectorParams,PointStruct
    vectors=encoder().encode([c['text'] for c in chunks],normalize_embeddings=True)
    q=client(); name=collection(vid)
    if q.collection_exists(name): q.delete_collection(name)
    q.create_collection(name, vectors_config=VectorParams(size=len(vectors[0]),distance=Distance.COSINE))
    q.upsert(name,points=[PointStruct(id=i,vector=v.tolist(),payload=c) for i,(v,c) in enumerate(zip(vectors,chunks))])

def hybrid(vid,question,chunks,lexical,timestamp=None):
    start=perf_counter(); baseline=lexical(question,chunks,timestamp); ranked=baseline; mode='BM25'
    if os.getenv('QDRANT_URL') and chunks:
        try:
            hits=client().query_points(collection(vid),query=encoder().encode(question,normalize_embeddings=True).tolist(),limit=15,score_threshold=.30).points
            scores={}; items={}
            for ranking in [baseline,[h.payload for h in hits]]:
                for i,c in enumerate(ranking):
                    key=(c['start'],c['type'],c['text']); items[key]=c; scores[key]=scores.get(key,0)+1/(60+i+1)
            ranked=[items[k] for k in sorted(scores,key=scores.get,reverse=True)]; mode='BM25 + semantic RRF'
            if ranked and os.getenv('RERANK','1')=='1':
                values=cross_encoder().predict([(question,c['text']) for c in ranked]); ranked=[c for _,c in sorted(zip(values,ranked),key=lambda x:float(x[0]),reverse=True)]; mode+=' + cross encoder'
        except Exception: logging.exception('Neural retrieval unavailable; using lexical evidence')
    return ranked[:5],{'method':mode,'latency_ms':round((perf_counter()-start)*1000,2)}

def metrics(ranked,relevant):
    import math
    relevant=set(relevant); hits=[int(x in relevant) for x in ranked]; ideal=sum(1/math.log2(i+2) for i in range(min(len(relevant),len(ranked))))
    return {'precision':sum(hits)/max(1,len(ranked)),'recall':sum(hits)/max(1,len(relevant)),'mrr':next((1/(i+1) for i,h in enumerate(hits) if h),0),'ndcg':sum(h/math.log2(i+2) for i,h in enumerate(hits))/ideal if ideal else 0}
