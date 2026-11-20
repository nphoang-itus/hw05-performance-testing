#!/usr/bin/env python3
"""Generate the JMeter test plans from docs/test-design.md (sections 2-3).

  python3 scripts/gen_jmx.py            # writes testplans/23120264_{Load,Stress,Spike,Endurance}_<date>.jmx

Every number that the design may tune is a JMeter property with the design default, e.g.
`${__P(threads,100)}`, so a plan can be smoke-tested without editing it:
  jmeter -n -t testplans/23120264_Load_20261120.jmx -Jthreads=1 -Jramp=1 -Jduration=20 -l /tmp/x.jtl
"""
import os
import sys
from xml.sax.saxutils import escape, quoteattr

STUDENT = "23120264"
DATE = "20261120"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "testplans")

SAVE_CONFIG = """<objProp>
  <name>saveConfig</name>
  <value class="SampleSaveConfiguration">
    <time>true</time><latency>true</latency><timestamp>true</timestamp><success>true</success>
    <label>true</label><code>true</code><message>true</message><threadName>true</threadName>
    <dataType>true</dataType><encoding>false</encoding><assertions>true</assertions>
    <subresults>true</subresults><responseData>false</responseData><samplerData>false</samplerData>
    <xml>false</xml><fieldNames>true</fieldNames><responseHeaders>false</responseHeaders>
    <requestHeaders>false</requestHeaders><responseDataOnError>false</responseDataOnError>
    <saveAssertionResultsFailureMessage>true</saveAssertionResultsFailureMessage>
    <assertionsResultsToSave>0</assertionsResultsToSave><bytes>true</bytes><sentBytes>true</sentBytes>
    <url>true</url><threadCounts>true</threadCounts><idleTime>true</idleTime><connectTime>true</connectTime>
  </value>
</objProp>"""


def java_hash(s):
    h = 0
    for ch in s:
        h = (31 * h + ord(ch)) & 0xFFFFFFFF
    return h - (1 << 32) if h >= (1 << 31) else h


def node(xml, children=""):
    """A JMeter element followed by its <hashTree>."""
    return f"{xml}\n<hashTree>\n{children}</hashTree>\n"


def leaf(xml):
    return f"{xml}\n<hashTree/>\n"


def sprop(name, value):
    return f'<stringProp name="{name}">{escape(str(value))}</stringProp>'


def bprop(name, value):
    return f'<boolProp name="{name}">{"true" if value else "false"}</boolProp>'


# ---------------------------------------------------------------- config elements
def http_defaults():
    return leaf(f"""<ConfigTestElement guiclass="HttpDefaultsGui" testclass="ConfigTestElement" testname="HTTP Request Defaults" enabled="true">
  <elementProp name="HTTPsampler.Arguments" elementType="Arguments" guiclass="HTTPArgumentsPanel" testclass="Arguments" testname="User Defined Variables" enabled="true">
    <collectionProp name="Arguments.arguments"/>
  </elementProp>
  {sprop("HTTPSampler.domain", "${__P(host,localhost)}")}
  {sprop("HTTPSampler.port", "${__P(port,3000)}")}
  {sprop("HTTPSampler.protocol", "http")}
  {sprop("HTTPSampler.contentEncoding", "UTF-8")}
  {sprop("HTTPSampler.connect_timeout", "5000")}
  {sprop("HTTPSampler.response_timeout", "30000")}
</ConfigTestElement>""")


def header_manager(name, headers):
    items = "".join(
        f'<elementProp name="" elementType="Header">{sprop("Header.name", k)}{sprop("Header.value", v)}</elementProp>'
        for k, v in headers)
    return leaf(f"""<HeaderManager guiclass="HeaderPanel" testclass="HeaderManager" testname={quoteattr(name)} enabled="true">
  <collectionProp name="HeaderManager.headers">{items}</collectionProp>
</HeaderManager>""")


def csv_dataset(filename, variables):
    return leaf(f"""<CSVDataSet guiclass="TestBeanGUI" testclass="CSVDataSet" testname={quoteattr(filename)} enabled="true">
  {sprop("delimiter", ",")}
  {sprop("fileEncoding", "UTF-8")}
  {sprop("filename", "${__P(datadir,../data)}/" + filename)}
  {bprop("ignoreFirstLine", True)}
  {bprop("quotedData", False)}
  {bprop("recycle", True)}
  {sprop("shareMode", "shareMode.all")}
  {bprop("stopThread", False)}
  {sprop("variableNames", variables)}
</CSVDataSet>""")


def think_timer(offset_default, range_default):
    return leaf(f"""<UniformRandomTimer guiclass="UniformRandomTimerGui" testclass="UniformRandomTimer" testname="Think time (uniform random)" enabled="true">
  {sprop("ConstantTimer.delay", "${__P(think_min," + str(offset_default) + ")}")}
  {sprop("RandomTimer.range", "${__P(think_range," + str(range_default) + ")}")}
</UniformRandomTimer>""")


# ---------------------------------------------------------------- samplers + their children
def assert_code(expected, ignore_status=False, name=None):
    return leaf(f"""<ResponseAssertion guiclass="AssertionGui" testclass="ResponseAssertion" testname={quoteattr(name or "Assert HTTP " + str(expected))} enabled="true">
  <collectionProp name="Asserion.test_strings"><stringProp name="{java_hash(str(expected))}">{expected}</stringProp></collectionProp>
  {sprop("Assertion.custom_message", "")}
  {sprop("Assertion.test_field", "Assertion.response_code")}
  {bprop("Assertion.assume_success", ignore_status)}
  <intProp name="Assertion.test_type">8</intProp>
</ResponseAssertion>""")


def assert_body_contains(text, name):
    return leaf(f"""<ResponseAssertion guiclass="AssertionGui" testclass="ResponseAssertion" testname={quoteattr(name)} enabled="true">
  <collectionProp name="Asserion.test_strings"><stringProp name="{java_hash(text)}">{escape(text)}</stringProp></collectionProp>
  {sprop("Assertion.custom_message", "")}
  {sprop("Assertion.test_field", "Assertion.response_data")}
  {bprop("Assertion.assume_success", False)}
  <intProp name="Assertion.test_type">16</intProp>
</ResponseAssertion>""")


def assert_json(path, name, expected=None):
    return leaf(f"""<JSONPathAssertion guiclass="JSONPathAssertionGui" testclass="JSONPathAssertion" testname={quoteattr(name)} enabled="true">
  {sprop("JSON_PATH", path)}
  {sprop("EXPECTED_VALUE", expected if expected is not None else "")}
  {bprop("JSONVALIDATION", expected is not None)}
  {bprop("EXPECT_NULL", False)}
  {bprop("INVERT", False)}
  {bprop("ISREGEX", False)}
</JSONPathAssertion>""")


def json_extract(var, path, name):
    return leaf(f"""<JSONPostProcessor guiclass="JSONPostProcessorGui" testclass="JSONPostProcessor" testname={quoteattr(name)} enabled="true">
  {sprop("JSONPostProcessor.referenceNames", var)}
  {sprop("JSONPostProcessor.jsonPathExprs", path)}
  {sprop("JSONPostProcessor.match_numbers", "1")}
  {sprop("JSONPostProcessor.defaultValues", var.upper() + "_NOT_FOUND")}
</JSONPostProcessor>""")


def sampler(label, method, path, body=None, children=""):
    if body is None:
        args = '<elementProp name="HTTPsampler.Arguments" elementType="Arguments" guiclass="HTTPArgumentsPanel" testclass="Arguments" testname="User Defined Variables" enabled="true"><collectionProp name="Arguments.arguments"/></elementProp>'
    else:
        args = f"""<elementProp name="HTTPsampler.Arguments" elementType="Arguments" guiclass="HTTPArgumentsPanel" testclass="Arguments" testname="User Defined Variables" enabled="true">
    <collectionProp name="Arguments.arguments">
      <elementProp name="" elementType="HTTPArgument">
        {bprop("HTTPArgument.always_encode", False)}
        {sprop("Argument.value", body)}
        {sprop("Argument.metadata", "=")}
      </elementProp>
    </collectionProp>
  </elementProp>"""
    return node(f"""<HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname={quoteattr(label)} enabled="true">
  {args}
  {sprop("HTTPSampler.path", path)}
  {sprop("HTTPSampler.method", method)}
  {bprop("HTTPSampler.follow_redirects", True)}
  {bprop("HTTPSampler.auto_redirects", False)}
  {bprop("HTTPSampler.use_keepalive", True)}
  {bprop("HTTPSampler.DO_MULTIPART_POST", False)}
  {bprop("HTTPSampler.postBodyRaw", body is not None)}
</HTTPSamplerProxy>""", children)


AUTH = lambda: header_manager("Authorization: Bearer ${token}", [("Authorization", "Bearer ${token}")])


def workflow(prefix=""):
    """The 7-request iteration of docs/test-design.md section 2."""
    p = prefix
    login = sampler(
        f"{p}01 POST /api/login", "POST", "/api/login",
        '{"email":"${email}","password":"${password}"}',
        assert_code(200) + assert_json("$.token", "Assert token present") + json_extract("token", "$.token", "Extract token"))
    rest = (
        sampler(f"{p}02 GET /api/products?search=", "GET", "/api/products?search=${keyword1}", None,
                assert_code(200) + assert_json("$[0].id", "Assert at least one product"))
        + sampler(f"{p}03 GET /api/products/:id", "GET", "/api/products/${product_id1}", None,
                  assert_code(200) + assert_json("$.id", "Assert id matches", "${product_id1}"))
        + sampler(f"{p}04 GET /api/products?search= (2)", "GET", "/api/products?search=${keyword2}", None,
                  assert_code(200) + assert_json("$[0].id", "Assert at least one product"))
        + sampler(f"{p}05 GET /api/products/:id (2)", "GET", "/api/products/${product_id2}", None,
                  assert_code(200) + assert_json("$.id", "Assert id matches", "${product_id2}"))
        + sampler(f"{p}06 POST /api/cart", "POST", "/api/cart",
                  '{"id":${cart_product_id},"name":"${cart_name}","price":${cart_price},"quantity":${quantity}}',
                  AUTH() + assert_code(200) + assert_body_contains("Added to cart", "Assert Added to cart"))
        + sampler(f"{p}07 POST /api/checkout", "POST", "/api/checkout",
                  '{"total_amount":${total_amount},"shipping_address":"${shipping_address}"}',
                  AUTH() + assert_code(200) + assert_json("$.orderId", "Assert orderId present")
                  + json_extract("orderId", "$.orderId", "Extract orderId")))
    guard = node(f"""<IfController guiclass="IfControllerPanel" testclass="IfController" testname="Only if login succeeded" enabled="true">
  {sprop("IfController.condition", "${JMeterThread.last_sample_ok}")}
  {bprop("IfController.evaluateAll", False)}
  {bprop("IfController.useExpression", True)}
</IfController>""", rest)
    return login + guard


def lockout_workflow():
    """docs/test-design.md D12: sai, sai, sai, dung -> 401, 401, 403, 403 (expected failures are assertions)."""
    def attempt(label, password_var, code):
        return sampler(label, "POST", "/api/login",
                       '{"email":"${lock_email}","password":"${' + password_var + '}"}',
                       assert_code(code, ignore_status=True, name=f"Expect HTTP {code}"))
    return (attempt("LOCKOUT 1 wrong password (expect 401)", "lock_wrong", 401)
            + attempt("LOCKOUT 2 wrong password (expect 401, account locks)", "lock_wrong", 401)
            + attempt("LOCKOUT 3 wrong password (expect 403)", "lock_wrong", 403)
            + attempt("LOCKOUT 4 correct password while locked (expect 403)", "lock_password", 403))


# ---------------------------------------------------------------- thread groups, listeners, plan
def thread_group(name, threads, ramp, delay, duration, children, loops="-1"):
    return node(f"""<ThreadGroup guiclass="ThreadGroupGui" testclass="ThreadGroup" testname={quoteattr(name)} enabled="true">
  {sprop("ThreadGroup.on_sample_error", "continue")}
  <elementProp name="ThreadGroup.main_controller" elementType="LoopController" guiclass="LoopControlPanel" testclass="LoopController" testname="Loop Controller" enabled="true">
    {bprop("LoopController.continue_forever", False)}
    {sprop("LoopController.loops", loops)}
  </elementProp>
  {sprop("ThreadGroup.num_threads", threads)}
  {sprop("ThreadGroup.ramp_time", ramp)}
  {bprop("ThreadGroup.scheduler", True)}
  {sprop("ThreadGroup.duration", duration)}
  {sprop("ThreadGroup.delay", delay)}
  {bprop("ThreadGroup.same_user_on_next_iteration", True)}
</ThreadGroup>""", children)


def main_group(name, threads, ramp, delay, duration, think, prefix=""):
    children = (csv_dataset("users.csv", "email,password")
                + csv_dataset("browse.csv", "keyword1,product_id1,keyword2,product_id2")
                + csv_dataset("order.csv", "cart_product_id,cart_name,cart_price,quantity,total_amount,shipping_address")
                + header_manager("Content-Type: application/json", [("Content-Type", "application/json")])
                + think_timer(*think)
                + workflow(prefix))
    return thread_group(name, threads, ramp, delay, duration, children)


def lockout_group(delay_default):
    children = (csv_dataset("lockout.csv", "lock_email,lock_password,lock_wrong")
                + header_manager("Content-Type: application/json", [("Content-Type", "application/json")])
                + lockout_workflow())
    return thread_group("Lockout probe (5 threads, one pass)", "${__P(lockout_threads,5)}", "1",
                        "${__P(lockout_delay," + str(delay_default) + ")}",
                        # scheduler on => duration must be > 0 ("Invalid duration 0" otherwise); the 1 loop ends it first
                        "${__P(lockout_duration,120)}", children, loops="1")


def listener(kind, error_only=False):
    cls = {"summary": ("SummaryReport", "Summary Report"),
           "aggregate": ("StatVisualizer", "Aggregate Report"),
           "tree": ("ViewResultsFullVisualizer", "View Results Tree (errors only)")}[kind]
    fname = "${__P(vrt_file,)}" if kind == "tree" else ""
    return leaf(f"""<ResultCollector guiclass="{cls[0]}" testclass="ResultCollector" testname={quoteattr(cls[1])} enabled="true">
  {bprop("ResultCollector.error_logging", error_only)}
  {SAVE_CONFIG}
  {sprop("filename", fname)}
</ResultCollector>""")


def test_plan(title, comments, groups, listener_xml):
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<jmeterTestPlan version="1.2" properties="5.0" jmeter="5.6.3">
<hashTree>
""" + node(f"""<TestPlan guiclass="TestPlanGui" testclass="TestPlan" testname={quoteattr(title)} enabled="true">
  {sprop("TestPlan.comments", comments)}
  {bprop("TestPlan.functional_mode", False)}
  {bprop("TestPlan.tearDown_on_shutdown", True)}
  {bprop("TestPlan.serialize_threadgroups", False)}
  <elementProp name="TestPlan.user_defined_variables" elementType="Arguments" guiclass="ArgumentsPanel" testclass="Arguments" testname="User Defined Variables" enabled="true">
    <collectionProp name="Arguments.arguments"/>
  </elementProp>
  {sprop("TestPlan.user_define_classpath", "")}
</TestPlan>""", http_defaults() + groups + listener_xml) + "</hashTree>\n</jmeterTestPlan>\n"


# ---------------------------------------------------------------- the plans (docs/test-design.md section 3)
def load_plan():
    groups = (main_group("Load - 100 VU", "${__P(threads,100)}", "${__P(ramp,60)}", "0", "${__P(duration,360)}", (1000, 2000))
              + lockout_group(30))
    return test_plan("HW05 Load test (23120264)",
                     "Load: 100 threads, ramp 60 s, hold to 360 s, think 1-3 s. Listener: Summary Report.",
                     groups, listener("summary"))


def stress_plan():
    groups = (main_group("Stress - ramp to 3000 VU", "${__P(threads,3000)}", "${__P(ramp,600)}", "0", "${__P(duration,720)}", (100, 300))
              + main_group("Canary - recovery probe (20 VU)", "${__P(canary_threads,20)}", "1",
                           "${__P(canary_delay,720)}", "${__P(canary_duration,90)}", (1000, 2000), prefix="CANARY ")
              + lockout_group(300))
    return test_plan("HW05 Stress test (23120264)",
                     "Stress: ramp to 3000 threads over 600 s then hold, think 0.1-0.4 s (knee seen at ~2000 threads in the probe); canary of 20 threads starts after the main group ends. Listener: Aggregate Report.",
                     groups, listener("aggregate"))


def spike_plan():
    groups = (main_group("Spike baseline - 50 VU", "${__P(base_threads,50)}", "10", "0", "${__P(duration,330)}", (1000, 2000))
              + main_group("Spike burst - 2500 VU", "${__P(spike_threads,2500)}", "${__P(spike_ramp,10)}",
                           "${__P(spike_delay,60)}", "${__P(spike_duration,130)}", (100, 300), prefix="SPIKE ")
              + lockout_group(30))
    return test_plan("HW05 Spike test (23120264)",
                     "Spike: 50 threads baseline (think 1-3 s), +2500 threads (think 0.1-0.4 s) in 10 s at t=60 s, held ~120 s. Listener: View Results Tree (errors only).",
                     groups, listener("tree", error_only=True))


def endurance_plan():
    groups = (main_group("Endurance - 1200 VU steady", "${__P(threads,1200)}", "${__P(ramp,60)}", "0", "${__P(duration,780)}", (100, 300))
              + lockout_group(60))
    return test_plan("HW05 Endurance test (23120264)",
                     "Endurance: 1200 threads (~70% of the ~6800 req/s knee found by the probe), ramp 60 s, 12 min steady, think 0.1-0.4 s. Listener: Summary Report.",
                     groups, listener("summary"))


PLANS = {"Load": load_plan, "Stress": stress_plan, "Spike": spike_plan, "Endurance": endurance_plan}

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for name, build in PLANS.items():
        path = os.path.normpath(os.path.join(OUT, f"{STUDENT}_{name}_{DATE}.jmx"))
        with open(path, "w", encoding="utf-8") as f:
            f.write(build())
        print("wrote", path)
