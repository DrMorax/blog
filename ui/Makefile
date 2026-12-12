.PHONY: dev build preview deploy deploy-cf deploy-nekoweb

dev:
	npm run dev

build:
	npm run build

preview: build
	npm run preview

deploy: build deploy-cf deploy-nekoweb

deploy-cf: build
	wrangler pages deploy ./dist --commit-dirty=true

deploy-nekoweb: build
	node ./scripts/deploy-nekoweb.mjs
