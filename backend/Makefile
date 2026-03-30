.PHONY: run dev install migrate seed lint

install:
	pip install -r requirements.txt

run:
	uvicorn app.main:app --host 0.0.0.0 --port 8000

dev:
	uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

migrate:
	alembic upgrade head

migration:
	alembic revision --autogenerate -m "$(name)"

seed:
	python seed.py

seed-custom:
	python seed.py --admin-email $(email) --admin-password $(password)

lint:
	ruff check app/

format:
	ruff format app/
