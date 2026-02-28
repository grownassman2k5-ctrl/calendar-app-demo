#!/bin/bash
# One-shot push script for calendar-app-demo
# Usage: bash push.sh
# Prerequisites:
#   1. Create the repo at https://github.com/new (name: calendar-app-demo, public, empty)
#   2. Run this script — git will prompt for username + Personal Access Token

set -e

REMOTE="https://github.com/grownassman2k5-ctrl/calendar-app-demo.git"

cd "$(dirname "$0")"

echo "Pushing to $REMOTE ..."
echo ""
echo "When prompted:"
echo "  Username: grownassman2k5-ctrl"
echo "  Password: paste your Personal Access Token (not your GitHub password)"
echo "  Get one at: https://github.com/settings/tokens/new?scopes=repo&description=calendar-app-demo"
echo ""

git push -u origin main

echo ""
echo "Done! View your repo at: https://github.com/grownassman2k5-ctrl/calendar-app-demo"
