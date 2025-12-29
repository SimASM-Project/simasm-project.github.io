// =================================================================
// SimASM Playground API Client
// =================================================================

// Backend API URL - Update after deploying to Render
const API_URL = 'https://simasm-playground-api.onrender.com';

// =================================================================
// Example descriptions
// =================================================================
const exampleDescriptions = {
    mm1_eg: {
        title: "M/M/1 Queue - Event Graph Model",
        description: "Single-server queue modeled using Event Graph formalism (Schruben, 1983).",
        theory: "M/M/1: Poisson arrivals (rate λ), Exponential service (rate μ), 1 server"
    },
    mm1_acd: {
        title: "M/M/1 Queue - Activity Cycle Diagram Model",
        description: "Single-server queue using ACD formalism (Tocher, 1960). Three-phase approach.",
        theory: "Equivalent to EG model but uses marking-based state representation"
    },
    littles_law_eg: {
        title: "Little's Law Experiment - Event Graph",
        description: "Verifies Little's Law (L = λW) using the Event Graph M/M/1 model.",
        theory: "L = λW where L = avg customers, λ = arrival rate, W = avg time in system"
    },
    littles_law_acd: {
        title: "Little's Law Experiment - Activity Cycle Diagram",
        description: "Verifies Little's Law using the ACD M/M/1 model.",
        theory: "For ρ=0.8: L≈4.0, W≈5.0, Lq≈3.2, Wq≈4.0"
    },
    stutter_equiv: {
        title: "Stutter Equivalence Verification",
        description: "Verifies that EG and ACD models are behaviorally equivalent.",
        theory: "W-stutter: traces match after removing consecutive duplicates"
    },
    counter: {
        title: "Simple Counter",
        description: "A basic example demonstrating SimASM syntax.",
        theory: null
    }
};

// =================================================================
// Example code snippets (short parameters for playground)
// =================================================================
const examples = {
    counter: `// Simple Counter Example
domain Object

var counter: Nat
var limit: Nat

main rule step =
    if counter < limit then
        counter := counter + 1
        print counter
    endif
endrule

init:
    counter := 0
    limit := 10
endinit`,

    mm1_eg: `// M/M/1 Queue - Event Graph Model
import Random as rnd
import Stdlib as lib

domain Object
domain Load <: Object
domain Event <: Object
domain ArriveEvent <: Event
domain FinishEvent <: Event

const iat_mean: Real
const ist_mean: Real
const sim_end_time: Real

var future_event_list: List<Event>
var sim_clocktime: Real
var load_id_counter: Nat
var queue: List<Load>
var server_busy: Bool
var arrival_count: Nat
var departure_count: Nat

var interarrival_time: rnd.exponential(iat_mean) as "arrivals"
var service_time: rnd.exponential(ist_mean) as "service"

dynamic function event_time(e: Event): Real
dynamic function event_load(e: Event): Load
dynamic function arrival_time(l: Load): Real
static function id(obj: Object): Nat

derived function queue_length(): Nat = lib.length(queue)

rule schedule_event(e: Event, time: Real) =
    event_time(e) := time
    lib.add(future_event_list, e)
endrule

rule arrive() =
    load_id_counter := load_id_counter + 1
    let load = new Load
    id(load) := load_id_counter
    arrival_time(load) := sim_clocktime
    arrival_count := arrival_count + 1
    lib.add(queue, load)

    if not server_busy and lib.length(queue) > 0 then
        start_service()
    endif

    let next_arrive = new ArriveEvent
    schedule_event(next_arrive, sim_clocktime + interarrival_time)
endrule

rule start_service() =
    let load = lib.first(queue)
    lib.remove(queue, load)
    server_busy := true

    let finish = new FinishEvent
    event_load(finish) := load
    schedule_event(finish, sim_clocktime + service_time)
endrule

rule finish(load: Load) =
    server_busy := false
    departure_count := departure_count + 1

    if lib.length(queue) > 0 then
        start_service()
    endif
endrule

rule timing_routine() =
    lib.sort(future_event_list, "event_time")
    let next_event = lib.pop(future_event_list)
    sim_clocktime := event_time(next_event)

    if next_event is ArriveEvent then
        arrive()
    endif
    if next_event is FinishEvent then
        finish(event_load(next_event))
    endif
endrule

init:
    iat_mean := 1.25
    ist_mean := 1.0
    sim_end_time := 50.0
    sim_clocktime := 0.0
    load_id_counter := 0
    queue := []
    server_busy := false
    future_event_list := []
    arrival_count := 0
    departure_count := 0

    let first_arrive = new ArriveEvent
    schedule_event(first_arrive, interarrival_time)
endinit

main rule main =
    if lib.length(future_event_list) > 0 and sim_clocktime < sim_end_time then
        timing_routine()
    endif
endrule`,

    mm1_acd: `// M/M/1 Queue - Activity Cycle Diagram Model
import Random as rnd
import Stdlib as lib

domain Object
domain Queue <: Object
domain Activity <: Object
domain Token <: Object
domain Job <: Token
domain Resource <: Token
domain BTOEvent <: Object

const C: Queue
const Q: Queue
const S: Queue
const Jobs: Queue
const Create: Activity
const Serve: Activity

const iat_mean: Real
const ist_mean: Real
const sim_end_time: Real

var future_event_list: List<BTOEvent>
var sim_clocktime: Real
var job_id_counter: Nat
var current_phase: String
var departure_count: Nat

var duration_create: rnd.exponential(iat_mean) as "arrivals"
var duration_serve: rnd.exponential(ist_mean) as "service"

dynamic function marking(q: Queue): Nat
dynamic function tokens(q: Queue): List<Token>
dynamic function bto_activity(e: BTOEvent): Activity
dynamic function bto_time(e: BTOEvent): Real
dynamic function bto_tokens(e: BTOEvent): List<Token>
dynamic function arrival_time(j: Job): Real
static function id(t: Token): Nat

derived function queue_length(): Nat = marking(Q)
derived function can_create(): Bool = marking(C) > 0
derived function can_serve(): Bool = marking(S) > 0 and marking(Q) > 0

rule at_begin_create() =
    marking(C) := marking(C) - 1
    let creator = lib.pop(tokens(C))
    let bto = new BTOEvent
    bto_activity(bto) := Create
    bto_time(bto) := sim_clocktime + duration_create
    bto_tokens(bto) := [creator]
    lib.add(future_event_list, bto)
endrule

rule at_end_create(bound_tokens: List<Token>) =
    let creator = lib.get(bound_tokens, 0)
    lib.add(tokens(C), creator)
    marking(C) := marking(C) + 1
    job_id_counter := job_id_counter + 1
    let job = new Job
    id(job) := job_id_counter
    arrival_time(job) := sim_clocktime
    lib.add(tokens(Q), job)
    marking(Q) := marking(Q) + 1
endrule

rule at_begin_serve() =
    marking(S) := marking(S) - 1
    let server = lib.pop(tokens(S))
    marking(Q) := marking(Q) - 1
    let job = lib.pop(tokens(Q))
    let bto = new BTOEvent
    bto_activity(bto) := Serve
    bto_time(bto) := sim_clocktime + duration_serve
    bto_tokens(bto) := [server, job]
    lib.add(future_event_list, bto)
endrule

rule at_end_serve(bound_tokens: List<Token>) =
    let server = lib.get(bound_tokens, 0)
    lib.add(tokens(S), server)
    marking(S) := marking(S) + 1
    let job = lib.get(bound_tokens, 1)
    departure_count := departure_count + 1
    lib.add(tokens(Jobs), job)
    marking(Jobs) := marking(Jobs) + 1
endrule

rule b_phase() =
    if can_create() then
        at_begin_create()
    elseif can_serve() then
        at_begin_serve()
    else
        current_phase := "time"
    endif
endrule

rule a_phase() =
    lib.sort(future_event_list, "bto_time")
    let bto = lib.pop(future_event_list)
    sim_clocktime := bto_time(bto)
    let activity = bto_activity(bto)
    let bound = bto_tokens(bto)
    if activity == Create then
        at_end_create(bound)
    endif
    if activity == Serve then
        at_end_serve(bound)
    endif
    current_phase := "scan"
endrule

init:
    iat_mean := 1.25
    ist_mean := 1.0
    sim_end_time := 50.0
    C := new Queue
    Q := new Queue
    S := new Queue
    Jobs := new Queue
    Create := new Activity
    Serve := new Activity
    marking(C) := 1
    marking(Q) := 0
    marking(S) := 1
    marking(Jobs) := 0
    tokens(C) := []
    tokens(Q) := []
    tokens(S) := []
    tokens(Jobs) := []
    let creator = new Resource
    id(creator) := 0
    lib.add(tokens(C), creator)
    let server = new Resource
    id(server) := 1
    lib.add(tokens(S), server)
    sim_clocktime := 0.0
    job_id_counter := 0
    future_event_list := []
    current_phase := "scan"
    departure_count := 0
endinit

main rule main =
    if sim_clocktime < sim_end_time then
        if current_phase == "scan" then
            b_phase()
        else
            if lib.length(future_event_list) > 0 then
                a_phase()
            endif
        endif
    endif
endrule`,

    littles_law_eg: `// Little's Law Verification - Event Graph M/M/1
// L = λW, Theoretical: L≈4.0, W≈5.0 for ρ=0.8

experiment LittlesLawEG:
    model := "mm1_eg.simasm"

    replication:
        count: 5
        warm_up_time: 20.0
        run_length: 100.0
        seed_strategy: "incremental"
        base_seed: 12345
    endreplication

    statistics:
        stat L_system: time_average
            expression: "queue_length() + (if server_busy then 1 else 0)"
        endstat

        stat L_queue: time_average
            expression: "queue_length()"
        endstat

        stat throughput: count
            expression: "departure_count"
        endstat
    endstatistics

    output:
        format: "csv"
        file_path: "littles_law_eg_results.csv"
    endoutput
endexperiment`,

    littles_law_acd: `// Little's Law Verification - ACD M/M/1
// Same as EG experiment but using ACD model

experiment LittlesLawACD:
    model := "mm1_acd.simasm"

    replication:
        count: 5
        warm_up_time: 20.0
        run_length: 100.0
        seed_strategy: "incremental"
        base_seed: 12345
    endreplication

    statistics:
        stat L_system: time_average
            expression: "queue_length() + (1 - marking(S))"
        endstat

        stat L_queue: time_average
            expression: "queue_length()"
        endstat

        stat throughput: count
            expression: "departure_count"
        endstat
    endstatistics

    output:
        format: "csv"
        file_path: "littles_law_acd_results.csv"
    endoutput
endexperiment`,

    stutter_equiv: `// Stutter Equivalence Verification: EG vs ACD
// Verifies behavioral equivalence under W-stutter

verification MM1_Stutter_Equivalence:
    models:
        import EG from "mm1_eg.simasm"
        import ACD from "mm1_acd.simasm"
    endmodels

    seed: 42

    labels:
        label busy for EG: "server_busy"
        label busy for ACD: "marking(S) == 0"
        label queue_empty for EG: "queue_length() == 0"
        label queue_empty for ACD: "queue_length() == 0"
    endlabels

    observables:
        observable server_busy:
            EG -> busy
            ACD -> busy
        endobservable

        observable queue_0:
            EG -> queue_empty
            ACD -> queue_empty
        endobservable
    endobservables

    check:
        type: stutter_equivalence
        run_length: 50.0
        timeout: 20
    endcheck

    output:
        format: "json"
        file_path: "mm1_stutter_equivalence_results.json"
        include_counterexample: true
    endoutput
endverification`
};

// =================================================================
// Initialize Monaco Editor
// =================================================================
let editor;
let firstRequest = true;

require.config({ paths: { vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min/vs' } });

require(['vs/editor/editor.main'], function () {
    registerSimASMLanguage(monaco);

    editor = monaco.editor.create(document.getElementById('editor'), {
        value: examples.counter,
        language: 'simasm',
        theme: 'simasm-dark',
        fontSize: 13,
        minimap: { enabled: false },
        automaticLayout: true,
        scrollBeyondLastLine: false,
        lineNumbers: 'on',
        tabSize: 4,
        insertSpaces: true,
        wordWrap: 'on'
    });

    checkAPIHealth();
});

// =================================================================
// API Communication
// =================================================================
async function checkAPIHealth() {
    const statusBadge = document.getElementById('statusBadge');

    try {
        const response = await fetch(API_URL + '/api/health', { method: 'GET', mode: 'cors' });

        if (response.ok) {
            const data = await response.json();
            if (data.simasm_available) {
                statusBadge.textContent = 'Ready';
                statusBadge.className = 'status-badge status-ready';
            } else {
                statusBadge.textContent = 'API Error';
                statusBadge.className = 'status-badge status-error';
            }
        } else {
            throw new Error('API not responding');
        }
    } catch (error) {
        statusBadge.textContent = 'Ready (may need wake-up)';
        statusBadge.className = 'status-badge status-ready';
        document.getElementById('coldStartWarning').style.display = 'block';
    }
}

async function runCode(code) {
    const statusBadge = document.getElementById('statusBadge');
    const runBtn = document.getElementById('runBtn');

    statusBadge.innerHTML = '<span class="spinner"></span>Running...';
    statusBadge.className = 'status-badge status-running';
    runBtn.disabled = true;

    if (firstRequest) {
        appendOutput('First request - server may need ~30 seconds to wake up...', 'info');
        firstRequest = false;
    }

    const startTime = Date.now();

    try {
        const response = await fetch(API_URL + '/api/run', {
            method: 'POST',
            mode: 'cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: code, timeout: 25 })
        });

        const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const result = await response.json();
        document.getElementById('coldStartWarning').style.display = 'none';

        if (result.success) {
            appendOutput(`Execution completed in ${result.execution_time.toFixed(2)}s (total: ${elapsed}s)`, 'success');
            if (result.console_output) {
                appendOutput('\n' + result.console_output);
            }
        } else {
            appendOutput(`Execution failed (${elapsed}s)`, 'error');
            if (result.error) appendOutput(result.error, 'error');
            if (result.console_output) appendOutput(result.console_output);
        }

    } catch (error) {
        const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
        appendOutput(`Request failed after ${elapsed}s: ${error.message}`, 'error');

        if (error.message.includes('Failed to fetch')) {
            appendOutput('\nThe server may be waking up. Please try again in 30 seconds.', 'info');
            document.getElementById('coldStartWarning').style.display = 'block';
        }
    } finally {
        statusBadge.textContent = 'Ready';
        statusBadge.className = 'status-badge status-ready';
        runBtn.disabled = false;
    }
}

// =================================================================
// UI Helpers
// =================================================================
function updateDescription(key) {
    const descEl = document.getElementById('exampleDescription');
    const desc = exampleDescriptions[key];

    if (desc) {
        let html = `<h3>${desc.title}</h3><p>${desc.description}</p>`;
        if (desc.theory) {
            html += `<div class="theory">${desc.theory}</div>`;
        }
        descEl.innerHTML = html;
    } else {
        descEl.innerHTML = '<h3>SimASM Playground</h3><p>Select an example to see its description.</p>';
    }
}

function clearOutput() {
    document.getElementById('consoleOutput').innerHTML = '';
}

function appendOutput(text, type = 'normal') {
    const consoleEl = document.getElementById('consoleOutput');
    const line = document.createElement('div');
    line.textContent = text;

    if (type === 'error') line.className = 'output-error';
    else if (type === 'success') line.className = 'output-success';
    else if (type === 'info') line.className = 'output-info';

    consoleEl.appendChild(line);
    consoleEl.scrollTop = consoleEl.scrollHeight;
}

// =================================================================
// Event Handlers
// =================================================================
document.getElementById('runBtn').addEventListener('click', () => {
    const source = editor.getValue();
    clearOutput();
    appendOutput('Sending code to SimASM server...');
    runCode(source);
});

document.getElementById('exampleSelect').addEventListener('change', (e) => {
    const key = e.target.value;
    if (key && examples[key]) {
        editor.setValue(examples[key]);
        updateDescription(key);
        clearOutput();
    }
});

document.querySelectorAll('.output-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.output-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const tabName = tab.dataset.tab;
        document.querySelectorAll('.output-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabName + 'Output').classList.add('active');
    });
});

document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const runBtn = document.getElementById('runBtn');
        if (!runBtn.disabled) runBtn.click();
    }
});
