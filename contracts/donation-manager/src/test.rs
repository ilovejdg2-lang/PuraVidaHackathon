#![cfg(test)]
//! Unit tests for the `donation-manager` template contract.
//!
//! This contract is the official `hello` template: the only exported function
//! today is `hello(env, to) -> Vec<String>`. There is no `__constructor`, so
//! every test boots a default `Env` and registers the contract with its default
//! (stateless) state.
//!
//! Test strategy:
//! - Behavior tests drive the public surface via the generated `ContractClient`
//!   and assert on the returned values. No functionality is invented; the tests
//!   only pin what the template already does.
//! - A snapshot reference test freezes the deterministic post-invocation state
//!   (ledger, auth, events) into `test_snapshots/reference/hello_snapshot.1.json`
//!   so an unintended change to the contract's behavior or storage layout shows
//!   up as a diff instead of a silent drift.

use super::*;
use soroban_sdk::testutils::{EnvTestConfig, Snapshot};
use soroban_sdk::{vec, Env, String};

/// Boot a test `Env` with auto-written snapshots disabled. Only the explicit
/// reference test below is allowed to pin state to disk; plain behavior tests
/// should not clutter the `test_snapshots/` tree.
fn test_env() -> Env {
    Env::new_with_config(EnvTestConfig {
        capture_snapshot_at_drop: false,
    })
}

/// Register the template contract and return its client.
fn deploy(env: &Env) -> ContractClient<'_> {
    let contract_id = env.register(Contract, ());
    ContractClient::new(env, &contract_id)
}

#[test]
fn test_hello_greets_the_user() {
    let env = test_env();
    let client = deploy(&env);

    let words = client.hello(&String::from_str(&env, "Dev"));

    assert_eq!(
        words,
        vec![
            &env,
            String::from_str(&env, "Hello"),
            String::from_str(&env, "Dev"),
        ]
    );
}

#[test]
fn test_hello_with_empty_string_preserves_two_element_shape() {
    let env = test_env();
    let client = deploy(&env);

    let words = client.hello(&String::from_str(&env, ""));

    assert_eq!(
        words.len(),
        2,
        "hello should always return exactly [Hello, to]"
    );
    assert_eq!(words.get(0).unwrap(), String::from_str(&env, "Hello"));
    assert_eq!(words.get(1).unwrap(), String::from_str(&env, ""));
}

#[test]
fn test_hello_echoes_input_verbatim() {
    let env = test_env();
    let client = deploy(&env);

    // The template is a pass-through for the second element; make sure it is
    // echoed verbatim (including non-ASCII and spacing) and never mangled.
    let subject = "Aurora & Ríos # 123";
    let words = client.hello(&String::from_str(&env, subject));

    assert_eq!(words.len(), 2);
    assert_eq!(words.get(0).unwrap(), String::from_str(&env, "Hello"));
    assert_eq!(words.get(1).unwrap(), String::from_str(&env, subject));
}

/// Freeze the deterministic post-call state (ledger, auth, events) produced by
/// a `hello` invocation. If the contract's behavior, storage layout, or event
/// emission ever drifts, this test fails with a diff against the committed
/// snapshot instead of silently changing behavior.
#[test]
fn hello_reference_snapshot() {
    let env = test_env();
    let client = deploy(&env);

    // Guard the call itself before comparing snapshots.
    let words = client.hello(&String::from_str(&env, "Dev"));
    assert_eq!(words.len(), 2);

    let actual = env.to_snapshot();
    let expected = Snapshot::read_file("test_snapshots/reference/hello_snapshot.1.json")
        .expect("committed reference snapshot must exist");
    assert_eq!(
        actual, expected,
        "contract behavior drifted from the frozen snapshot"
    );
}
