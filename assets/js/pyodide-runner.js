// Pyodide Runner for SimASM
// Handles Python execution in the browser using Pyodide

class SimASMRunner {
    constructor(options = {}) {
        this.pyodide = null;
        this.initialized = false;
        this.initializing = false;
        this.onOutput = options.onOutput || console.log;
        this.onError = options.onError || console.error;
        this.onStatus = options.onStatus || (() => {});
    }

    async initialize() {
        if (this.initialized) return true;
        if (this.initializing) {
            // Wait for existing initialization
            while (this.initializing) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            return this.initialized;
        }

        this.initializing = true;
        this.onStatus('loading', 'Loading Pyodide...');

        try {
            // Load Pyodide
            this.pyodide = await loadPyodide({
                indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.24.1/full/'
            });

            this.onStatus('loading', 'Installing dependencies...');

            // Install required packages
            await this.pyodide.loadPackage(['micropip', 'numpy']);

            // Install lark parser via micropip
            await this.pyodide.runPythonAsync(`
import micropip
await micropip.install('lark')
            `);

            this.onStatus('loading', 'Setting up SimASM...');

            // Set up SimASM mock/shim for browser
            // This provides a simplified version that works in browser
            await this.pyodide.runPythonAsync(this.getSimASMShim());

            this.initialized = true;
            this.onStatus('ready', 'SimASM ready');
            return true;

        } catch (error) {
            this.onError('Initialization failed: ' + error.message);
            this.onStatus('error', 'Failed to initialize');
            return false;
        } finally {
            this.initializing = false;
        }
    }

    getSimASMShim() {
        // Simplified SimASM implementation for browser demonstration
        return `
import sys
from io import StringIO
from lark import Lark, Transformer, v_args
import random

# SimASM Grammar (simplified for browser)
SIMASM_GRAMMAR = r'''
start: (statement)*

statement: import_stmt
         | domain_decl
         | var_decl
         | const_decl
         | function_decl
         | rule_decl
         | main_rule_decl
         | init_block

import_stmt: "import" NAME "as" NAME
domain_decl: "domain" NAME ("<:" NAME)?
var_decl: "var" NAME ":" type_expr (":=" expr)?
        | "var" NAME ":" rnd_expr "as" STRING
const_decl: "const" NAME ":" type_expr
function_decl: func_modifier "function" NAME "(" params? ")" ":" type_expr ("=" expr)?
func_modifier: "static" | "dynamic" | "derived"
rule_decl: "rule" NAME "(" params? ")" "=" statements "endrule"
main_rule_decl: "main" "rule" NAME "=" statements "endrule"
init_block: "init" ":" statements "endinit"

statements: statement_item*
statement_item: assignment
              | if_stmt
              | while_stmt
              | print_stmt
              | skip_stmt

assignment: NAME ":=" expr
if_stmt: "if" expr "then" statements ("elseif" expr "then" statements)* ("else" statements)? "endif"
while_stmt: "while" expr "do" statements "endwhile"
print_stmt: "print" expr
skip_stmt: "skip"

rnd_expr: "rnd" "." NAME "(" args? ")"
type_expr: NAME ("<" type_expr ">")?
params: param ("," param)*
param: NAME ":" type_expr
args: expr ("," expr)*

expr: or_expr
or_expr: and_expr ("or" and_expr)*
and_expr: not_expr ("and" not_expr)*
not_expr: "not" not_expr | comparison
comparison: arith_expr (comp_op arith_expr)?
comp_op: "==" | "!=" | "<" | ">" | "<=" | ">="
arith_expr: term (("+"|"-") term)*
term: factor (("*"|"/"|"%") factor)*
factor: "-" factor | atom
atom: NUMBER | STRING | "true" | "false" | NAME | func_call | "(" expr ")" | list_expr
func_call: (NAME ".")? NAME "(" args? ")"
list_expr: "[" args? "]"

NAME: /[a-zA-Z_][a-zA-Z0-9_]*/
NUMBER: /\\d+(\\.\\d*)?/
STRING: /"[^"]*"/
COMMENT: /\\/\\/[^\\n]*/
ML_COMMENT: /\\/\\*[\\s\\S]*?\\*\\//

%import common.WS
%ignore WS
%ignore COMMENT
%ignore ML_COMMENT
'''

class SimASMState:
    """Holds the state of a SimASM model during execution"""
    def __init__(self):
        self.variables = {}
        self.constants = {}
        self.domains = {'Object': set()}
        self.functions = {}
        self.random_streams = {}
        self.rules = {}
        self.main_rule = None
        self.output = []

    def print(self, value):
        self.output.append(str(value))

class SimASMInterpreter:
    """Simple interpreter for SimASM models"""

    def __init__(self):
        self.parser = Lark(SIMASM_GRAMMAR, start='start', parser='lalr')
        self.state = SimASMState()

    def parse(self, source):
        """Parse SimASM source code"""
        return self.parser.parse(source)

    def run(self, source, steps=10):
        """Parse and execute a SimASM model"""
        try:
            tree = self.parse(source)
            self._process_declarations(tree)
            self._run_init()

            results = []
            for step in range(steps):
                if self.state.main_rule:
                    self._execute_statements(self.state.main_rule)
                results.append(dict(self.state.variables))

            return {
                'success': True,
                'steps': results,
                'output': self.state.output,
                'final_state': dict(self.state.variables)
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }

    def _process_declarations(self, tree):
        """Process all declarations in the AST"""
        for child in tree.children:
            if child is None:
                continue
            if child.data == 'domain_decl':
                name = str(child.children[0])
                self.state.domains[name] = set()
            elif child.data == 'var_decl':
                name = str(child.children[0])
                self.state.variables[name] = None
            elif child.data == 'const_decl':
                name = str(child.children[0])
                self.state.constants[name] = None
            elif child.data == 'main_rule_decl':
                self.state.main_rule = child.children[2]  # statements
            elif child.data == 'init_block':
                self.state.init_block = child.children[0]  # statements

    def _run_init(self):
        """Execute initialization block"""
        if hasattr(self.state, 'init_block') and self.state.init_block:
            self._execute_statements(self.state.init_block)

    def _execute_statements(self, statements_node):
        """Execute a block of statements"""
        if statements_node is None:
            return
        for stmt in statements_node.children:
            if stmt is None:
                continue
            self._execute_statement(stmt)

    def _execute_statement(self, stmt):
        """Execute a single statement"""
        if stmt.data == 'assignment':
            name = str(stmt.children[0])
            value = self._eval_expr(stmt.children[1])
            self.state.variables[name] = value
        elif stmt.data == 'if_stmt':
            cond = self._eval_expr(stmt.children[0])
            if cond:
                self._execute_statements(stmt.children[1])
        elif stmt.data == 'print_stmt':
            value = self._eval_expr(stmt.children[0])
            self.state.print(value)
        elif stmt.data == 'skip_stmt':
            pass

    def _eval_expr(self, expr):
        """Evaluate an expression"""
        if expr is None:
            return None

        if hasattr(expr, 'data'):
            if expr.data in ('expr', 'or_expr', 'and_expr', 'not_expr', 'comparison', 'arith_expr', 'term', 'factor', 'atom'):
                if len(expr.children) == 1:
                    return self._eval_expr(expr.children[0])
                elif len(expr.children) == 2:
                    # Unary or binary operation
                    op = str(expr.children[0]) if hasattr(expr.children[0], 'type') else expr.children[0]
                    if op == 'not':
                        return not self._eval_expr(expr.children[1])
                    elif op == '-':
                        return -self._eval_expr(expr.children[1])
                elif len(expr.children) >= 3:
                    left = self._eval_expr(expr.children[0])
                    op = str(expr.children[1]) if hasattr(expr.children[1], 'type') else self._eval_expr(expr.children[1])
                    right = self._eval_expr(expr.children[2])
                    return self._apply_op(left, op, right)
            elif expr.data == 'func_call':
                return self._eval_func_call(expr)
            elif expr.data == 'list_expr':
                return [self._eval_expr(c) for c in (expr.children[0].children if expr.children else [])]
            return None
        else:
            # Token
            val = str(expr)
            if val == 'true':
                return True
            elif val == 'false':
                return False
            elif val.startswith('"'):
                return val[1:-1]
            elif '.' in val:
                return float(val)
            elif val.isdigit():
                return int(val)
            elif val in self.state.variables:
                return self.state.variables[val]
            elif val in self.state.constants:
                return self.state.constants[val]
            return val

    def _apply_op(self, left, op, right):
        """Apply a binary operator"""
        if op == '+': return left + right
        if op == '-': return left - right
        if op == '*': return left * right
        if op == '/': return left / right if right != 0 else 0
        if op == '%': return left % right if right != 0 else 0
        if op == '==': return left == right
        if op == '!=': return left != right
        if op == '<': return left < right
        if op == '>': return left > right
        if op == '<=': return left <= right
        if op == '>=': return left >= right
        if op == 'and': return left and right
        if op == 'or': return left or right
        return None

    def _eval_func_call(self, expr):
        """Evaluate a function call"""
        parts = [str(c) for c in expr.children if c is not None and hasattr(c, 'type') and c.type == 'NAME']
        if len(parts) >= 2:
            module, func = parts[0], parts[1]
            if module == 'lib':
                if func == 'length':
                    args = self._get_args(expr)
                    if args and isinstance(args[0], list):
                        return len(args[0])
                    return 0
        return 0

    def _get_args(self, expr):
        """Extract arguments from function call"""
        for child in expr.children:
            if hasattr(child, 'data') and child.data == 'args':
                return [self._eval_expr(c) for c in child.children]
        return []


# Create global interpreter instance
_interpreter = SimASMInterpreter()

def parse_model(source):
    """Parse a SimASM model and return the AST"""
    return _interpreter.parse(source)

def run_model(source, steps=10):
    """Run a SimASM model for a given number of steps"""
    interpreter = SimASMInterpreter()
    return interpreter.run(source, steps)

print("SimASM browser runtime initialized")
`;
    }

    async runCode(source, steps = 10) {
        if (!this.initialized) {
            const success = await this.initialize();
            if (!success) return null;
        }

        try {
            // Escape the source code for Python
            const escapedSource = source.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n');

            const result = await this.pyodide.runPythonAsync(`
result = run_model('''${escapedSource}''', ${steps})
import json
json.dumps(result)
            `);

            return JSON.parse(result);

        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    async parseCode(source) {
        if (!this.initialized) {
            const success = await this.initialize();
            if (!success) return null;
        }

        try {
            const escapedSource = source.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n');

            await this.pyodide.runPythonAsync(`
tree = parse_model('''${escapedSource}''')
            `);

            return { success: true, message: 'Parse successful' };

        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SimASMRunner };
}
