# syntax=docker/dockerfile:1
# The `bootcamp` API with its web app on vantage-server:
#   docker build --build-arg API=bootcamp -t bootcamp .
ARG WEB_DEV=romaninsh/vantage-web-dev:1.20.0
ARG SERVER=romaninsh/vantage-server:1.20.1

# The built site is plain files, so this stage runs natively even when the image is for another platform.
FROM --platform=$BUILDPLATFORM ${WEB_DEV} AS web
ARG API
RUN test -n "$API" || { echo "pass --build-arg API=<name> (api/<name>.yaml)" >&2; exit 1; }
COPY --chown=node:node web/${API} /app
RUN node /opt/vantage/entrypoint/main.mjs build --out /app/out

FROM ${SERVER}
ARG API
COPY application.yaml /app/project/application.yaml
COPY datasource /app/project/datasource
COPY table /app/project/table
COPY api /app/project/api
COPY action /app/project/action
COPY lib /app/project/lib
# "Move from Basecamp" is not connected here: its script has no tokens (and the image no Python),
# so the actions that use it answer that Basecamp isn't set up.
COPY scripts/bc_cmd.py scripts/bc.py /app/project/scripts/
COPY --from=web /app/out /app/web
ENV VANTAGE_API=${API}
CMD ["--static", "/app/web"]
