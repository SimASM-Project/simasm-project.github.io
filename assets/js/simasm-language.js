// SimASM Language Definition for Monaco Editor
// Provides syntax highlighting, auto-completion, and language configuration

const simasmLanguage = {
    // Language ID
    id: 'simasm',

    // File extensions
    extensions: ['.simasm'],

    // Aliases
    aliases: ['SimASM', 'simasm', 'ASM'],

    // Monaco monarch tokenizer definition
    tokenizer: {
        defaultToken: 'invalid',
        tokenPostfix: '.simasm',

        // Keywords for model definitions
        modelKeywords: [
            'import', 'as', 'domain', 'const', 'var',
            'static', 'dynamic', 'derived', 'function',
            'rule', 'main', 'init', 'endrule', 'endinit'
        ],

        // Control flow keywords
        controlKeywords: [
            'if', 'then', 'elseif', 'else', 'endif',
            'while', 'do', 'endwhile',
            'forall', 'choose', 'with', 'in',
            'par', 'endpar', 'seq', 'endseq',
            'skip', 'let', 'print', 'new'
        ],

        // Experiment/Verification keywords
        experimentKeywords: [
            'experiment', 'endexperiment',
            'verification', 'endverification',
            'model', 'replication', 'endreplication',
            'statistics', 'endstatistics', 'stat', 'endstat',
            'output', 'endoutput',
            'models', 'endmodels', 'from',
            'seed', 'labels', 'endlabels', 'label', 'for',
            'observables', 'endobservables', 'observable', 'endobservable',
            'check', 'endcheck', 'type',
            'count', 'warm_up_time', 'run_length', 'seed_strategy',
            'base_seed', 'seeds', 'format', 'file_path',
            'timeout', 'k_max', 'skip_init_steps', 'include_counterexample'
        ],

        // Logical operators
        operators: [
            'and', 'or', 'not', 'true', 'false'
        ],

        // Built-in types
        typeKeywords: [
            'Nat', 'Real', 'Bool', 'String', 'Any', 'List', 'Set', 'Object'
        ],

        // Built-in modules
        builtinModules: [
            'rnd', 'lib', 'Random', 'Stdlib'
        ],

        // Distribution functions
        distributions: [
            'exponential', 'uniform', 'normal', 'poisson',
            'triangular', 'constant', 'bernoulli'
        ],

        // Library functions
        libFunctions: [
            'length', 'add', 'remove', 'first', 'last', 'sort',
            'apply_rule', 'min', 'max', 'sum', 'isEmpty', 'contains'
        ],

        // Symbols and operators
        symbols: /[=><!~?:&|+\-*\/\^%]+/,

        // Brackets
        brackets: [
            { open: '(', close: ')', token: 'delimiter.parenthesis' },
            { open: '[', close: ']', token: 'delimiter.bracket' },
            { open: '<', close: '>', token: 'delimiter.angle' }
        ],

        // Tokenizer rules
        tokenizer: {
            root: [
                // Comments
                [/\/\/.*$/, 'comment'],
                [/\/\*/, 'comment', '@comment'],

                // Strings
                [/"([^"\\]|\\.)*$/, 'string.invalid'],
                [/"/, 'string', '@string'],

                // Numbers
                [/\d+\.\d*/, 'number.float'],
                [/\d+/, 'number'],

                // Keywords and identifiers
                [/[a-zA-Z_]\w*/, {
                    cases: {
                        '@modelKeywords': 'keyword',
                        '@controlKeywords': 'keyword.control',
                        '@experimentKeywords': 'keyword.experiment',
                        '@operators': 'keyword.operator',
                        '@typeKeywords': 'type',
                        '@builtinModules': 'variable.predefined',
                        '@distributions': 'function.builtin',
                        '@libFunctions': 'function.builtin',
                        '@default': 'identifier'
                    }
                }],

                // Operators
                [/:=/, 'operator.assignment'],
                [/<:/, 'operator.inheritance'],
                [/->/, 'operator.arrow'],
                [/[<>]=?/, 'operator.comparison'],
                [/[!=]=/, 'operator.comparison'],
                [/[+\-*\/%]/, 'operator.arithmetic'],
                [/[=]/, 'operator'],

                // Delimiters
                [/[{}()\[\]]/, '@brackets'],
                [/[;,.]/, 'delimiter'],
                [/:/, 'delimiter.colon'],

                // Whitespace
                [/\s+/, 'white']
            ],

            comment: [
                [/[^\/*]+/, 'comment'],
                [/\*\//, 'comment', '@pop'],
                [/[\/*]/, 'comment']
            ],

            string: [
                [/[^\\"]+/, 'string'],
                [/\\./, 'string.escape'],
                [/"/, 'string', '@pop']
            ]
        }
    },

    // Language configuration
    configuration: {
        comments: {
            lineComment: '//',
            blockComment: ['/*', '*/']
        },
        brackets: [
            ['{', '}'],
            ['[', ']'],
            ['(', ')'],
            ['<', '>']
        ],
        autoClosingPairs: [
            { open: '{', close: '}' },
            { open: '[', close: ']' },
            { open: '(', close: ')' },
            { open: '<', close: '>' },
            { open: '"', close: '"' },
            { open: "'", close: "'" }
        ],
        surroundingPairs: [
            { open: '{', close: '}' },
            { open: '[', close: ']' },
            { open: '(', close: ')' },
            { open: '<', close: '>' },
            { open: '"', close: '"' }
        ],
        folding: {
            markers: {
                start: /^\s*(rule|main\s+rule|init|if|while|forall|par|experiment|verification|replication|statistics|output|models|labels|observables|check)\b/,
                end: /^\s*(endrule|endinit|endif|endwhile|endforall|endpar|endexperiment|endverification|endreplication|endstatistics|endoutput|endmodels|endlabels|endobservables|endcheck)\b/
            }
        },
        indentationRules: {
            increaseIndentPattern: /^\s*(rule|main\s+rule|init|if|else|elseif|while|forall|par|experiment|verification|replication|statistics|output|models|labels|observables|check|stat|observable)\b.*$/,
            decreaseIndentPattern: /^\s*(endrule|endinit|endif|else|elseif|endwhile|endforall|endpar|endexperiment|endverification|endreplication|endstatistics|endoutput|endmodels|endlabels|endobservables|endcheck|endstat|endobservable)\b.*$/
        }
    },

    // Completions provider
    completions: {
        // Model structure snippets
        snippets: [
            {
                label: 'domain',
                insertText: 'domain ${1:Name}',
                documentation: 'Define a new domain (entity type)'
            },
            {
                label: 'domain-extends',
                insertText: 'domain ${1:Name} <: ${2:Parent}',
                documentation: 'Define a domain that extends another'
            },
            {
                label: 'var',
                insertText: 'var ${1:name}: ${2:Type}',
                documentation: 'Declare a mutable variable'
            },
            {
                label: 'const',
                insertText: 'const ${1:name}: ${2:Type}',
                documentation: 'Declare a constant'
            },
            {
                label: 'rule',
                insertText: 'rule ${1:name}(${2:params}) =\n\t${3:// body}\nendrule',
                documentation: 'Define a rule (transition function)'
            },
            {
                label: 'main-rule',
                insertText: 'main rule ${1:step} =\n\t${2:// main simulation step}\nendrule',
                documentation: 'Define the main simulation step rule'
            },
            {
                label: 'init',
                insertText: 'init:\n\t${1:// initialization}\nendinit',
                documentation: 'Define initialization block'
            },
            {
                label: 'if-then',
                insertText: 'if ${1:condition} then\n\t${2:// body}\nendif',
                documentation: 'Conditional statement'
            },
            {
                label: 'if-then-else',
                insertText: 'if ${1:condition} then\n\t${2:// then}\nelse\n\t${3:// else}\nendif',
                documentation: 'Conditional with else branch'
            },
            {
                label: 'while',
                insertText: 'while ${1:condition} do\n\t${2:// body}\nendwhile',
                documentation: 'While loop'
            },
            {
                label: 'forall',
                insertText: 'forall ${1:x} in ${2:domain} with ${3:condition} do\n\t${4:// body}\nendforall',
                documentation: 'For-all iteration'
            },
            {
                label: 'static-function',
                insertText: 'static function ${1:name}(${2:params}): ${3:Type} = ${4:expr}',
                documentation: 'Define a static (immutable) function'
            },
            {
                label: 'dynamic-function',
                insertText: 'dynamic function ${1:name}(${2:params}): ${3:Type}',
                documentation: 'Define a dynamic (mutable) function'
            },
            {
                label: 'derived-function',
                insertText: 'derived function ${1:name}(): ${2:Type} =\n\t${3:expr}',
                documentation: 'Define a derived (computed) function'
            },
            {
                label: 'random-exponential',
                insertText: 'var ${1:name}: rnd.exponential(${2:mean}) as "${3:stream_name}"',
                documentation: 'Exponential random variable'
            },
            {
                label: 'random-uniform',
                insertText: 'var ${1:name}: rnd.uniform(${2:min}, ${3:max}) as "${4:stream_name}"',
                documentation: 'Uniform random variable'
            },
            {
                label: 'experiment',
                insertText: [
                    'experiment ${1:Name}:',
                    '\tmodel := "${2:path/to/model.simasm}"',
                    '\t',
                    '\treplication:',
                    '\t\tcount: ${3:10}',
                    '\t\twarm_up_time: ${4:0}',
                    '\t\trun_length: ${5:1000}',
                    '\t\tseed_strategy: "incremental"',
                    '\t\tbase_seed: ${6:42}',
                    '\tendreplication',
                    '\t',
                    '\tstatistics:',
                    '\t\t${7:// statistics definitions}',
                    '\tendstatistics',
                    '\t',
                    '\toutput:',
                    '\t\tformat: "json"',
                    '\t\tfile_path: "${8:output.json}"',
                    '\tendoutput',
                    'endexperiment'
                ].join('\n'),
                documentation: 'Define a simulation experiment'
            },
            {
                label: 'verification',
                insertText: [
                    'verification ${1:Name}:',
                    '\tmodels:',
                    '\t\timport ${2:ModelA} from "${3:path/to/model_a.simasm}"',
                    '\t\timport ${4:ModelB} from "${5:path/to/model_b.simasm}"',
                    '\tendmodels',
                    '\t',
                    '\tseed: ${6:42}',
                    '\t',
                    '\tlabels:',
                    '\t\t${7:// label definitions}',
                    '\tendlabels',
                    '\t',
                    '\tobservables:',
                    '\t\t${8:// observable definitions}',
                    '\tendobservables',
                    '\t',
                    '\tcheck:',
                    '\t\ttype: stutter_equivalence',
                    '\t\trun_length: ${9:1000}',
                    '\tendcheck',
                    'endverification'
                ].join('\n'),
                documentation: 'Define a verification specification'
            }
        ]
    }
};

// Register the language with Monaco
function registerSimASMLanguage(monaco) {
    // Register the language
    monaco.languages.register({
        id: simasmLanguage.id,
        extensions: simasmLanguage.extensions,
        aliases: simasmLanguage.aliases
    });

    // Set the tokenizer
    monaco.languages.setMonarchTokensProvider(simasmLanguage.id, simasmLanguage.tokenizer);

    // Set the language configuration
    monaco.languages.setLanguageConfiguration(simasmLanguage.id, simasmLanguage.configuration);

    // Register completion provider
    monaco.languages.registerCompletionItemProvider(simasmLanguage.id, {
        provideCompletionItems: function(model, position) {
            const word = model.getWordUntilPosition(position);
            const range = {
                startLineNumber: position.lineNumber,
                endLineNumber: position.lineNumber,
                startColumn: word.startColumn,
                endColumn: word.endColumn
            };

            const suggestions = [];

            // Add keyword completions
            const allKeywords = [
                ...simasmLanguage.tokenizer.modelKeywords,
                ...simasmLanguage.tokenizer.controlKeywords,
                ...simasmLanguage.tokenizer.experimentKeywords,
                ...simasmLanguage.tokenizer.operators,
                ...simasmLanguage.tokenizer.typeKeywords
            ];

            allKeywords.forEach(keyword => {
                suggestions.push({
                    label: keyword,
                    kind: monaco.languages.CompletionItemKind.Keyword,
                    insertText: keyword,
                    range: range
                });
            });

            // Add snippets
            simasmLanguage.completions.snippets.forEach(snippet => {
                suggestions.push({
                    label: snippet.label,
                    kind: monaco.languages.CompletionItemKind.Snippet,
                    insertText: snippet.insertText,
                    insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                    documentation: snippet.documentation,
                    range: range
                });
            });

            // Add built-in functions
            simasmLanguage.tokenizer.libFunctions.forEach(fn => {
                suggestions.push({
                    label: 'lib.' + fn,
                    kind: monaco.languages.CompletionItemKind.Function,
                    insertText: 'lib.' + fn + '(${1})',
                    insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                    range: range
                });
            });

            // Add distribution functions
            simasmLanguage.tokenizer.distributions.forEach(dist => {
                suggestions.push({
                    label: 'rnd.' + dist,
                    kind: monaco.languages.CompletionItemKind.Function,
                    insertText: 'rnd.' + dist + '(${1})',
                    insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                    range: range
                });
            });

            return { suggestions: suggestions };
        }
    });

    // Define custom theme for SimASM
    monaco.editor.defineTheme('simasm-dark', {
        base: 'vs-dark',
        inherit: true,
        rules: [
            { token: 'keyword', foreground: '569CD6', fontStyle: 'bold' },
            { token: 'keyword.control', foreground: 'C586C0' },
            { token: 'keyword.experiment', foreground: '4EC9B0' },
            { token: 'keyword.operator', foreground: '569CD6' },
            { token: 'type', foreground: '4EC9B0' },
            { token: 'variable.predefined', foreground: 'DCDCAA' },
            { token: 'function.builtin', foreground: 'DCDCAA' },
            { token: 'identifier', foreground: '9CDCFE' },
            { token: 'number', foreground: 'B5CEA8' },
            { token: 'number.float', foreground: 'B5CEA8' },
            { token: 'string', foreground: 'CE9178' },
            { token: 'string.escape', foreground: 'D7BA7D' },
            { token: 'comment', foreground: '6A9955', fontStyle: 'italic' },
            { token: 'operator', foreground: 'D4D4D4' },
            { token: 'operator.assignment', foreground: 'D4D4D4' },
            { token: 'operator.inheritance', foreground: '569CD6' },
            { token: 'operator.arrow', foreground: '569CD6' },
            { token: 'operator.comparison', foreground: 'D4D4D4' },
            { token: 'operator.arithmetic', foreground: 'D4D4D4' },
            { token: 'delimiter', foreground: 'D4D4D4' },
            { token: 'delimiter.colon', foreground: 'D4D4D4' }
        ],
        colors: {
            'editor.background': '#1E1E1E',
            'editor.foreground': '#D4D4D4'
        }
    });
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { simasmLanguage, registerSimASMLanguage };
}
