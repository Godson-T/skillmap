import { canonicalSkill } from '../../shared/skills.js';

const tasks = new Map(Object.entries({
  'LLM Evaluation': 'Label 20 representative examples. Score two prompt versions against the same rubric and document three regressions or failure cases.',
  'Data Quality': 'Run one batch with a duplicate, a missing ID, and a conflicting record. Show how each is handled and verify a rerun produces the same output.',
  RAG: 'Index ten public documents. For ten questions, check whether the retrieved passages support each answer and record unsupported claims.',
  'Vector Search': 'Label the relevant document for ten queries. Compare keyword and vector retrieval on how often the right document appears in the first three results.',
  'Context Engineering': 'Run ten tasks with two context budgets. Compare task success and input tokens, then document one case where compression dropped essential evidence.',
  'Tool Calling': 'Connect a read-only tool to an assistant. Test a valid request, invalid arguments, a timeout, and a duplicate call. Record the expected result for each.',
  'Structured Outputs': 'Define a response schema and validate 20 outputs. Add tests for missing fields, wrong types, and a safe fallback.',
  'Human-in-the-loop Review': 'Label ten ambiguous cases for escalation. Run the workflow and report missed escalations and unnecessary reviews separately.',
  'AI Observability': 'Trace 50 requests to a sample service. Report p95 latency, failures, and cost per successful task before and after one change.',
  'Prompt Engineering': 'Write a scoring rubric, hold the model fixed, and compare two prompts on the same 20 examples. Save the failures alongside the scores.',
  Teamwork: 'Review a classmate’s pull request. Agree on one change, then record how you resolved the feedback.',
  'Written Communication': 'Write a one-page setup guide. Ask a teammate to follow it from a clean checkout and revise the first unclear step.',
  'Problem Solving': 'Reproduce an unexpected result, test two explanations, and show which observation rules one out.',
  'Stakeholder Communication': 'Explain a technical decision to a nontechnical reader. State the trade-off and ask them to summarize the decision.',
  'AI Fundamentals': 'Compare a rule-based classifier with a learned model. Give one input where each approach fails and explain why.',
  Statistics: 'Compute the mean and spread of two small samples. Explain why the same mean can hide different distributions.',
  'Machine Learning': 'Split a labeled dataset into training and held-out examples. Fit a baseline and compare its held-out performance.',
  'Model Evaluation': 'Build a confusion matrix on held-out examples and explain which mistakes cost more for your use case.',
  'Deep Learning': 'Train a small network and compare its validation loss with a simple baseline across epochs.',
  'Programming Fundamentals': 'Write a function that calculates a quiz average. Handle an empty list and test it with three examples.',
  'Debugging and Testing': 'Reproduce a failing input, write a test for it, fix the bug, and show the passing test.',
  'Data Structures & Algorithms': 'Count repeated words with a list and a hash map. Test both on the same inputs and explain when the map helps.',
  'Algorithm Complexity': 'Implement linear and binary search. Count comparisons as sorted inputs double and explain the growth rates.',
  'Object-Oriented Design': 'Model a library loan and return. Test an overdue return and explain which object owns each rule.',
  Databricks: 'Databricks is a platform for data engineering, analytics and machine learning. Load a small dataset in a Databricks notebook, transform it with SQL, and verify the row counts before and after.',
  'CS Fundamentals': 'Trace a short program from source code to execution. Explain how the CPU, memory and operating system each contribute.',
  'Operating Systems': 'Trace two processes sharing a file. Explain what a lock protects and demonstrate the expected output.',
  'Computer Networking': 'Trace a browser request from DNS lookup to HTTP response and explain one observable failure.',
  Docker: 'Containerize a small API and run it from a clean checkout using the README alone.',
  Kubernetes: 'Deploy a two-replica service locally, delete one pod, and verify the service still responds.',
  TypeScript: 'Type an API response and show that the compiler catches a deliberately invalid field.',
  React: 'Build a searchable list that handles loading, empty results, and a failed request.',
  'Node.js': 'Build a JSON endpoint and test its success and invalid-input responses.',
  PostgreSQL: 'Join two related tables and use EXPLAIN to compare a query before and after adding an index.',
  SQL: 'Write a join and an aggregate over a small dataset, then verify the totals by hand.',
  Git: 'Make a feature branch, resolve a merge conflict, and verify the final history.',
  Python: 'Write a script that validates a CSV and test it with both valid and malformed rows.',
  'CI/CD': 'Set up a pipeline that blocks a release on a failing test, then demonstrate a passing release.',
  'REST APIs': 'Implement a resource endpoint and test its success, missing-resource, and invalid-input responses.',
}).map(([label, task]) => [canonicalSkill(label).id, task]));

export function checkpoint(skill) {
  return tasks.get(canonicalSkill(skill)?.id) ??
    `Demonstrate ${skill} on one task from your target role. Record the steps, the expected result, and a check someone else can repeat.`;
}
