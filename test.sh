#!/bin/bash
# Test sleep-mcp server

NODE="/Users/jgtcdghun/.nvm/versions/node/v20.19.2/bin/node"
SERVER="/Users/jgtcdghun/workspace/sleep-mcp/src/index.js"
TIMEOUT="/usr/local/bin/gtimeout"

# Test 1: tools/list
echo "=== Test 1: tools/list ==="
printf '{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n' | $TIMEOUT 5 $NODE $SERVER 2>/dev/null
echo ""

# Test 2: tools/call sleep with 2 seconds
echo "=== Test 2: sleep 2 seconds ==="
printf '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"sleep","arguments":{"seconds":2}}}\n' | $TIMEOUT 10 $NODE $SERVER 2>/dev/null
echo ""