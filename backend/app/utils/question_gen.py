import random

RANGES = {
    "easy": (1, 10),
    "medium": (1, 50),
    "hard": (1, 100),
    "extreme": (10, 999),
}


def generate_question(operation: str, difficulty: str) -> dict[str, int | str]:
    lo, hi = RANGES[difficulty]
    op = operation if operation != "mixed" else random.choice(["add", "sub", "mul", "div"])
    a = random.randint(lo, hi)
    b = random.randint(lo, hi)

    if op == "sub":
        a, b = max(a, b), min(a, b)
    if op == "div":
        b = random.randint(1, 12)
        a = b * random.randint(1, 12)

    symbols = {"add": "+", "sub": "-", "mul": "x", "div": "/"}
    answers = {"add": a + b, "sub": a - b, "mul": a * b, "div": a // b}

    return {"question": f"{a} {symbols[op]} {b}", "answer": answers[op], "operation": op}
