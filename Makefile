SITE_DIR = site
TERRAFORM_DIR = terraform

.DEFAULT_GOAL := help

setup:
	cd $(SITE_DIR) && npm install

env:
	cd $(TERRAFORM_DIR) && \
	AWS_REGION=$$(terraform output -raw aws_region) && \
	TABLE_NAME=$$(terraform output -raw table_name) && \
	IDENTITY_POOL_ID=$$(terraform output -raw cognito_identity_pool_id) && \
	printf "VITE_AWS_REGION=%s\nVITE_TABLE_NAME=%s\nVITE_COGNITO_IDENTITY_POOL_ID=%s\n" "$$AWS_REGION" "$$TABLE_NAME" "$$IDENTITY_POOL_ID" > ../$(SITE_DIR)/.env

run:
	cd $(SITE_DIR) && npm run dev

test: setup
	cd $(SITE_DIR) && npm run lint && npm test

test-browser: setup
	cd $(SITE_DIR) && npx playwright install chromium && npm run test:browser

build: setup
	cd $(SITE_DIR) && npm run build

apply:
	cd $(TERRAFORM_DIR) && terraform init -input=false && terraform apply -input=false -auto-approve

help:
	@echo "setup        - npm install in site/"
	@echo "env          - write site/.env from terraform outputs"
	@echo "run          - run site dev server"
	@echo "test         - lint and unit tests (100% coverage of utils.js required)"
	@echo "test-browser - Playwright tests on the production build; screenshots in site/test-results"
	@echo "build        - build site into site/dist"
	@echo "apply        - terraform init + apply (needs TF_VAR_owm_api_key; CI runs this on push to main)"

.PHONY: setup env run test test-browser build apply help
