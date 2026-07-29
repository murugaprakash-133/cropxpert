# app.py
from flask import Flask, jsonify, request, session
from flask_cors import CORS
import cv2
import numpy as np
import base64
import io
import os

from scripts.inference import inference as inferenceYOLO
from scripts.chat import chatbot, class_info_dict
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("FLASK_SECRET_KEY")
CORS(app)


def detect(image):
    inferencedImage, classesInDataset, classesInImage = inferenceYOLO(image)
    imageClassesList = list(set(classesInImage))

    label = ", ".join([str(classesInDataset[x]) for x in imageClassesList])

    # Save detection results in session (user-specific, not global)
    session["labels"] = imageClassesList
    session["classes"] = classesInDataset

    return inferencedImage, label


def chatfront(message):
    labels = session.get("labels", [])
    classes = session.get("classes", {})

    # Collect disease info
    info = ""
    for i, x in enumerate(labels):
        name = str(classes.get(x, "Unknown"))
        infoCurrent = str(class_info_dict.get(name, "No info available."))
        if i >= len(labels) - 1:
            info += f"{name}: {infoCurrent}"
        else:
            info += f"{name}: {infoCurrent}, "

    # Call chatbot
    response = chatbot(info, message)
    return response


@app.route('/upload', methods=['POST'])
def upload():
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400

    file = request.files['file']

    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400

    try:
        in_memory_file = io.BytesIO()
        file.save(in_memory_file)
        data = np.frombuffer(in_memory_file.getvalue(), dtype=np.uint8)
        image = cv2.imdecode(data, cv2.IMREAD_COLOR)

        # Resize for YOLO (optional, improves speed)
        image = cv2.resize(image, (640, 640))

        inferencedImage, label = detect(image)
        _, buffer = cv2.imencode('.jpg', inferencedImage)
        jpg_as_text = base64.b64encode(buffer).decode('utf-8')

        return jsonify({'image': jpg_as_text, 'label': label}), 200
    except Exception as e:
        return jsonify({'error': f'Failed to process the image: {str(e)}'}), 500


@app.route('/chat', methods=['POST'])
def chat():
    if not request.json or 'message' not in request.json:
        return jsonify({'error': 'Invalid request'}), 400

    data = request.get_json()
    user_message = data['message']

    bot_response = chatfront(user_message)

    return jsonify({'response': bot_response}), 200


if __name__ == '__main__':
    app.run(debug=True)
