


const expressionDisplay = document.getElementById("expression");
const resultDisplay = document.getElementById("result");
const angleModeDisplay = document.getElementById("angle-mode");
const historyList = document.getElementById("history-list");
const buttons = document.querySelectorAll("[data-key]");

let expression = "";
let angleMode = "DEG";
let memory = 0;
let answer = 0;
let secondMode = false;
let history = [];

function tokenize(input) {
  const tokens = [];
  let i = 0;
  while (i < input.length) {
    const char = input[i];
    if (/\s/.test(char)) { i++; continue; }
    if (/[0-9.]/.test(char)) {
      let number = "";
      while (i < input.length && /[0-9.]/.test(input[i])) { number += input[i++]; }
      if ((number.match(/\./g) || []).length > 1) { throw new Error("Invalid number"); }
      tokens.push({ type: "number", value: Number(number) });
      continue;
    }
    if (char === "π") { tokens.push({ type: "number", value: Math.PI }); i++; continue; }
    if (/[a-zA-Z]/.test(char)) {
      let name = "";
      while (i < input.length && /[a-zA-Z]/.test(input[i])) { name += input[i++]; }
      name = name.toLowerCase();
      const functions = ["sin", "cos", "tan", "asin", "acos", "atan", "log", "ln", "sqrt"];
      if (functions.includes(name)) { tokens.push({ type: "function", value: name }); }
      else if (name === "pi") { tokens.push({ type: "number", value: Math.PI }); }
      else if (name === "e") { tokens.push({ type: "number", value: Math.E }); }
      else { throw new Error("Unknown function"); }
      continue;
    }
    if ("+-*/^!%".includes(char)) { tokens.push({ type: "operator", value: char }); i++; continue; }
    if (char === "(") { tokens.push({ type: "left", value: char }); i++; continue; }
    if (char === ")") { tokens.push({ type: "right", value: char }); i++; continue; }
    throw new Error("Invalid character");
  }
  const expanded = [];
  for (let j = 0; j < tokens.length; j++) {
    const current = tokens[j];
    const previous = expanded[expanded.length - 1];
    const previousEndsValue = previous &&
      (previous.type === "number" || previous.type === "right" ||
      (previous.type === "operator" && ["!", "%"].includes(previous.value)));
    const currentStartsValue = current.type === "number" || current.type === "function" || current.type === "left";
    if (previousEndsValue && currentStartsValue) { expanded.push({ type: "operator", value: "*" }); }
    expanded.push(current);
  }
  return expanded;
}

const precedence = { "+": 1, "-": 1, "*": 2, "/": 2, "neg": 3, "pos": 3, "^": 4, "!": 5, "%": 5 };

function toRPN(tokens) {
  const output = [];
  const stack = [];
  let previous = null;
  for (const token of tokens) {
    if (token.type === "number") { output.push(token); }
    else if (token.type === "function") { stack.push(token); }
    else if (token.type === "operator") {
      let op = token.value;
      if ((op === "+" || op === "-") &&
        (previous === null || previous.type === "operator" || previous.type === "left" || previous.type === "function")) {
        op = op === "-" ? "neg" : "pos";
      }
      if (op === "!" || op === "%") {
        output.push({ type: "operator", value: op });
        previous = token;
        continue;
      }
      const current = { type: "operator", value: op };
      while (stack.length && op !== "neg" && op !== "pos") {
        const top = stack[stack.length - 1];
        if (top.type !== "operator") break;
        const higher = precedence[top.value] > precedence[op];
        const equalLeft = precedence[top.value] === precedence[op] && op !== "^";
        if (higher || equalLeft) { output.push(stack.pop()); } else { break; }
      }
      stack.push(current);
    }
    else if (token.type === "left") { stack.push(token); }
    else if (token.type === "right") {
      while (stack.length && stack[stack.length - 1].type !== "left") { output.push(stack.pop()); }
      if (!stack.length) { throw new Error("Mismatched brackets"); }
      stack.pop();
      if (stack.length && stack[stack.length - 1].type === "function") { output.push(stack.pop()); }
    }
    previous = token;
  }
  while (stack.length) {
    const token = stack.pop();
    if (token.type === "left" || token.type === "right") { throw new Error("Mismatched brackets"); }
    output.push(token);
  }
  return output;
}

function factorial(n) {
  if (!Number.isInteger(n) || n < 0 || n > 170) { throw new Error("Invalid factorial"); }
  let result = 1;
  for (let i = 2; i <= n; i++) { result *= i; }
  return result;
}

function applyFunction(name, value) {
  const radians = angleMode === "DEG" ? value * Math.PI / 180 : value;
  switch (name) {
    case "sin": return Math.sin(radians);
    case "cos": return Math.cos(radians);
    case "tan": return Math.tan(radians);
    case "asin": {
      const result = Math.asin(value);
      return angleMode === "DEG" ? result * 180 / Math.PI : result;
    }
    case "acos": {
      const result = Math.acos(value);
      return angleMode === "DEG" ? result * 180 / Math.PI : result;
    }
    case "atan": {
      const result = Math.atan(value);
      return angleMode === "DEG" ? result * 180 / Math.PI : result;
    }
    case "log": return Math.log10(value);
    case "ln": return Math.log(value);
    case "sqrt": return Math.sqrt(value);
    default: throw new Error("Unknown function");
  }
}

function evaluateRPN(tokens) {
  const stack = [];
  for (const token of tokens) {
    if (token.type === "number") { stack.push(token.value); continue; }
    if (token.type === "function") {
      if (stack.length < 1) { throw new Error("Missing value"); }
      const value = stack.pop();
      stack.push(applyFunction(token.value, value));
      continue;
    }
    if (token.type === "operator") {
      const op = token.value;
      if (op === "neg" || op === "pos") {
        if (stack.length < 1) { throw new Error("Missing value"); }
        const value = stack.pop();
        stack.push(op === "neg" ? -value : value);
        continue;
      }
      if (op === "!" || op === "%") {
        if (stack.length < 1) { throw new Error("Missing value"); }
        const value = stack.pop();
        stack.push(op === "!" ? factorial(value) : value / 100);
        continue;
      }
      if (stack.length < 2) { throw new Error("Invalid expression"); }
      const b = stack.pop();
      const a = stack.pop();
      let result;
      switch (op) {
        case "+": result = a + b; break;
        case "-": result = a - b; break;
        case "*": result = a * b; break;
        case "/":
          if (b === 0) throw new Error("Cannot divide by zero");
          result = a / b;
          break;
        case "^": result = Math.pow(a, b); break;
        default: throw new Error("Invalid operator");
      }
      stack.push(result);
    }
  }
  if (stack.length !== 1 || !Number.isFinite(stack[0])) { throw new Error("Math error"); }
  return stack[0];
}

function calculate(input) {
  if (!input.trim()) { throw new Error("Enter an expression"); }
  return evaluateRPN(toRPN(tokenize(input)));
}

function formatNumber(value) { return Number(value.toPrecision(12)).toString(); }

function updateDisplay() {
  expressionDisplay.value = expression;
  if (!expression) { resultDisplay.textContent = "0"; }
}

function showResult() {
  try {
    const result = calculate(expression);
    answer = result;
    resultDisplay.textContent = formatNumber(result);
    history.unshift(expression + " = " + formatNumber(result));
    history = history.slice(0, 30);
    updateHistory();
  } catch (error) {
    resultDisplay.textContent = error.message;
  }
}

function updateHistory() {
  historyList.innerHTML = "";
  history.forEach(item => {
    const li = document.createElement("li");
    li.textContent = item;
    historyList.appendChild(li);
  });
}

document.getElementById("clear-history").addEventListener("click", () => { history = []; updateHistory(); });

function appendValue(value) { expression += value; updateDisplay(); }

function handleButton(key) {
  if (secondMode) {
    const secondFunctions = { "sin(": "asin(", "cos(": "acos(", "tan(": "atan(" };
    key = secondFunctions[key] || key;
  }
  if (key === "AC") { expression = ""; resultDisplay.textContent = "0"; }
  else if (key === "DEL") { expression = expression.slice(0, -1); }
  else if (key === "=") { showResult(); secondMode = false; }
  else if (key === "DEG") {
    angleMode = angleMode === "DEG" ? "RAD" : "DEG";
    angleModeDisplay.textContent = angleMode;
  }
  else if (key === "SECOND") { secondMode = !secondMode; }
  else if (key === "ANS") { appendValue(String(answer)); }
  else if (key === "M+" || key === "M-") {
    try {
      const value = expression ? calculate(expression) : 0;
      memory += key === "M+" ? value : -value;
    } catch (error) {
      resultDisplay.textContent = error.message;
    }
  }
  else if (key === "MR") { appendValue(String(memory)); }
  else if (key === "MC") { memory = 0; }
  else { appendValue(key); }
  updateDisplay();
}

buttons.forEach(button => { button.addEventListener("click", () => { handleButton(button.dataset.key); }); });

document.addEventListener("keydown", event => {
  const key = event.key;
  if (/^[0-9.]$/.test(key) || "+-*/^()%!".includes(key)) { appendValue(key); }
  else if (key === "Enter" || key === "=") { showResult(); }
  else if (key === "Backspace") { expression = expression.slice(0, -1); updateDisplay(); }
  else if (key === "Escape") { expression = ""; resultDisplay.textContent = "0"; updateDisplay(); }
});

updateDisplay();
angleModeDisplay.textContent = angleMode;
