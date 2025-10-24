# typing-speed-test

u need to install emcc in ur pc to compile the c program using 
emcc typing.c -o c_logic.js -O3 -s WASM=1 -s MODULARIZE=1 -s EXPORT_NAME="'createModule'" -s EXPORTED_RUNTIME_METHODS="['cwrap', 'UTF8ToString', 'stringToUTF8']"
