#!/usr/bin/env python3

# MIT License
#
# Copyright (c) 2026 jmfrohs & lBader44
#
# Permission is hereby granted, free of charge, to any person obtaining a copy
# of this software and associated documentation files (the "Software"), to deal
# in the Software without restriction, including without limitation the rights
# to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
# copies of the Software, and to permit persons to whom the Software is
# furnished to do so, subject to the following conditions:
#
# The above copyright notice and this permission notice shall be included in all
# copies or substantial portions of the Software.
#
# THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
# IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
# FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
# AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
# LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
# OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
# SOFTWARE.

import os
import subprocess
import sys


def main() -> int:
    script_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "format.js")

    if not os.path.exists(script_path):
        print(f"ERROR: Formatter script not found: {script_path}", file=sys.stderr)
        return 1

    try:
        result = subprocess.run(["node", script_path, *sys.argv[1:]])
        return result.returncode
    except FileNotFoundError:
        print("ERROR: Node.js not found. Please install Node.js.", file=sys.stderr)
        return 1
    except Exception as err:
        print(f"ERROR: An error occurred while running the formatter: {err}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
