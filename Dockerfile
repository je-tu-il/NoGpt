FROM python:3.12-slim
WORKDIR /app
COPY web_app.py .
COPY www ./www
EXPOSE 8088
CMD ["python", "web_app.py", "--telephone", "--no-browser"]
