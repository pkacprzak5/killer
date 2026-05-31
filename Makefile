PYTHON ?= python3
PIP ?= $(PYTHON) -m pip

.PHONY: setup backend frontend seed test-backend test-frontend docker-build docker-up

setup:
	cd backend && $(PIP) install -r requirements.txt
	cd frontend && npm install

backend:
	cd backend && FLASK_APP=app:create_app $(PYTHON) -m flask run --debug

frontend:
	cd frontend && npm run dev

seed:
	cd backend && FLASK_APP=app:create_app $(PYTHON) -m flask seed --players=12

test-backend:
	cd backend && $(PYTHON) -m pytest

test-frontend:
	cd frontend && npm run test

docker-build:
	docker build -t justbridge-killer .

docker-up:
	docker compose up --build
