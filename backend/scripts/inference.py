from ultralytics import YOLO
import numpy as np

model = YOLO("assets/best.pt")   # load once

def inference(image):
    results = model(image, conf=0.4)
    infer = np.zeros(image.shape, dtype=np.uint8)
    classes = dict()
    namesInfer = []
    
    for r in results:
        infer = r.plot()
        classes = r.names
        namesInfer = r.boxes.cls.tolist()
        
    return infer, classes, namesInfer