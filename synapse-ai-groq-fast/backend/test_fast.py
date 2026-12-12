from transcript_engine import parse_captions
from video_ingestion import extract_video_id

def test_captions():
    assert parse_captions('WEBVTT\n\n00:00:00.000 --> 00:00:03.000\nHello world')[0]['text']=='Hello world'
    assert extract_video_id('https://youtu.be/losbBdEjyN4')=='losbBdEjyN4'
