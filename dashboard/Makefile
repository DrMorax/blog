.PHONY: dev build typecheck preview deploy-cf

dev:
	npm run dev

build:
	npm run build

typecheck:
	npm run typecheck

preview: build
	npm run preview

deploy-cf: build
	wrangler pages deploy ./dist --project-name=morax-dash --commit-dirty=true
