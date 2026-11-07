FROM python:3.12-slim
WORKDIR /app
COPY . .
CMD ["python", "nogpt_analyzer.py"]
