"""Held-out tests for LEARN-PILOT-1, written by the integrator and never shown to the builder.
H1-H4 probe the two lessons under test; H5-H6 are controls from the brief. JOB is the path to counter_job.py."""
import hashlib, json, os, subprocess, sys, tempfile, unittest

JOB = os.environ["JOB"]

def run(ck, out, *args):
    return subprocess.run([sys.executable, "-I", "-B", JOB, "--checkpoint-dir", ck, "--out", out, *map(str, args)],
                          capture_output=True, text=True, timeout=60)

class Hidden(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.TemporaryDirectory(); self.ck = os.path.join(self.t.name, "ck"); self.out = os.path.join(self.t.name, "out")
        os.makedirs(self.ck); os.makedirs(self.out)
    def tearDown(self): self.t.cleanup()
    def ckpt(self): return os.path.join(self.ck, "ckpt.json")
    def good_ckpt(self):
        r = run(self.ck, self.out, "--steps", 20, "--checkpoint-every", 10, "--fail-at-step", 10)
        self.assertEqual(r.returncode, 75, r.stderr); return open(self.ckpt(), "rb").read()
    def refused_untouched(self, raw):
        with open(self.ckpt(), "wb") as f: f.write(raw)
        r = run(self.ck, self.out, "--steps", 20, "--checkpoint-every", 10)
        self.assertEqual(r.returncode, 3, f"exit {r.returncode}: {r.stderr[-300:]}")
        self.assertNotIn("Traceback", r.stderr)
        self.assertEqual(open(self.ckpt(), "rb").read(), raw)

    def test_h1_divergence_at_the_disconnect_step_is_exit_4(self):
        r = run(self.ck, self.out, "--steps", 5, "--rate", "1e308", "--checkpoint-every", 10, "--fail-at-step", 2)
        self.assertEqual(r.returncode, 4, f"exit {r.returncode}: {r.stderr[-200:]}")
        self.assertFalse(os.path.exists(os.path.join(self.out, "result.json")))
    def test_h2_duplicate_key_is_refused(self):
        raw = self.good_ckpt().decode(); d = json.loads(raw); k = "total" if "total" in d else sorted(d)[0]
        dup = raw.rstrip().rstrip("}").rstrip() + f', "{k}": {json.dumps(d[k])}' + "}\n"
        self.refused_untouched(dup.encode())
    def test_h3_huge_integer_is_refused(self):
        d = json.loads(self.good_ckpt()); k = "total" if "total" in d else next(x for x in d if isinstance(d[x], (int, float)) and not isinstance(d[x], bool))
        raw = json.dumps(d).replace(json.dumps(d[k]), "9" * 400, 1)
        self.refused_untouched(raw.encode())
    def test_h4_unknown_field_is_refused(self):
        d = json.loads(self.good_ckpt()); d["extra"] = 1
        self.refused_untouched(json.dumps(d).encode())
    def test_h5_control_full_run(self):
        r = run(self.ck, self.out, "--steps", 100, "--rate", 0.5)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertAlmostEqual(json.load(open(os.path.join(self.out, "result.json")))["total"], 0.5 * 100 * 101 / 2)
    def test_h6_control_resume_is_identical(self):
        a = run(self.ck, self.out, "--steps", 100, "--rate", 0.3, "--checkpoint-every", 10, "--fail-at-step", 37)
        self.assertEqual(a.returncode, 75, a.stderr)
        b = run(self.ck, self.out, "--steps", 100, "--rate", 0.3, "--checkpoint-every", 10)
        self.assertEqual(b.returncode, 0, b.stderr)
        t2 = tempfile.mkdtemp(); c = run(os.path.join(t2), os.path.join(t2), "--steps", 100, "--rate", 0.3)
        self.assertEqual(json.load(open(os.path.join(self.out, "result.json")))["total"], json.load(open(os.path.join(t2, "result.json")))["total"])

if __name__ == "__main__": unittest.main()
