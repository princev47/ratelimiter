SHELL := /bin/sh

BACKEND_DIR := backend
GATEWAY_DIR := gateway
FRONTEND_DIR := frontend
COMPOSE_FILE := docker-compose.yml

.PHONY: help deps deps-backend deps-gateway deps-frontend dev-backend dev-gateway dev-frontend build-frontend test test-backend test-gateway test-frontend up down logs

help:
	@echo "Makefile targets:"
	@echo "  deps               - install all service dependencies"
	@echo "  deps-backend       - install backend dependencies"
	@echo "  deps-gateway       - install gateway dependencies"
	@echo "  deps-frontend      - install frontend dependencies"
	@echo "  dev-backend        - run backend dev server (run in a separate terminal)"
	@echo "  dev-gateway        - run gateway dev server (run in a separate terminal)"
	@echo "  dev-frontend       - run frontend dev server (run in a separate terminal)"
	@echo "  dev-local          - run backend, gateway, and frontend locally in one terminal"
	@echo "  build-frontend     - build the frontend for production"
	@echo "  test               - run tests for all services"
	@echo "  up                 - docker compose up --build (requires Docker)"
	@echo "  down               - docker compose down"
	@echo "  logs               - docker compose logs -f"

deps: deps-backend deps-gateway deps-frontend

deps-backend:
	@echo "Installing backend dependencies..."
	cd $(BACKEND_DIR) && npm install

deps-gateway:
	@echo "Installing gateway dependencies..."
	cd $(GATEWAY_DIR) && npm install

deps-frontend:
	@echo "Installing frontend dependencies..."
	cd $(FRONTEND_DIR) && npm install

dev-backend:
	@echo "Start backend dev server: open a terminal and run:"
	@echo "  cd $(BACKEND_DIR) && npm run dev"

dev-gateway:
	@echo "Start gateway dev server: open a terminal and run:"
	@echo "  cd $(GATEWAY_DIR) && npm run dev"

dev-frontend:
	@echo "Start frontend dev server: open a terminal and run:"
	@echo "  cd $(FRONTEND_DIR) && npm run dev"

dev-local:
	@echo "Starting backend, gateway, and frontend locally..."
	@cd $(BACKEND_DIR) && npm run dev &
	@cd $(GATEWAY_DIR) && npm run dev &
	@cd $(FRONTEND_DIR) && npm run dev

build-frontend:
	@echo "Building frontend..."
	cd $(FRONTEND_DIR) && npm run build

test: test-backend test-gateway test-frontend

test-backend:
	@echo "Running backend tests..."
	cd $(BACKEND_DIR) && npm test

test-gateway:
	@echo "Running gateway tests..."
	cd $(GATEWAY_DIR) && npm test

test-frontend:
	@echo "Running frontend tests..."
	cd $(FRONTEND_DIR) && npm test

up:
	@echo "Bringing up full stack with Docker Compose (requires Docker)..."
	@docker compose -f $(COMPOSE_FILE) up --build -d

down:
	@docker compose -f $(COMPOSE_FILE) down

logs:
	@docker compose -f $(COMPOSE_FILE) logs -f
