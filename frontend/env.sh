#!/bin/sh

# Replace environment variables in JavaScript files
for file in /usr/share/nginx/html/static/js/*.js; do
    if [ -f "$file" ]; then
        # Replace environment variables
        sed -i "s|REACT_APP_API_URL_PLACEHOLDER|${REACT_APP_API_URL:-http://localhost:5000/api}|g" "$file"
        sed -i "s|REACT_APP_SOCKET_URL_PLACEHOLDER|${REACT_APP_SOCKET_URL:-http://localhost:5000}|g" "$file"
    fi
done

echo "Environment variables substituted successfully"