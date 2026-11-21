#!/bin/sh
cd /app/lib/sendme
exec gjs -m /app/lib/sendme/dist/main.js "$@"
