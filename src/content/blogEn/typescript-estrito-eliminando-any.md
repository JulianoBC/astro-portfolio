---
title: "Strict TypeScript in Practice: Eliminating any and Hardening API Contracts"
description: "Practical strategies to eradicate the use of 'any', implement rigorous validation at application boundaries with runtime schemas, and build predictable code."
pubDate: "2026-08-10"
tags: ["TypeScript", "Best Practices", "Typing", "Clean Code", "APIs"]
---

# Strict TypeScript in Practice: Eliminating any and Hardening API Contracts

When TypeScript was widely adopted across the industry, a central promise was guaranteeing predictability and eliminating runtime errors. However, in many projects, indiscriminate use of the `any` type creates a **false sense of security**:

> *Using `any` in TypeScript is like turning off the fire alarm because the noise is annoying.*

The `any` type not only silences errors where it is declared: it spreads virally to every function that receives that data, disabling the compiler exactly where you needed it most.

Below are the fundamental techniques for building a **Zero Any** codebase and hardening your API contracts.

---

## 1. Replace `any` with `unknown`

Whenever you receive data whose structure is not known at compile time (like a `fetch` response, a webhook payload, or localStorage reads), never use `any`. Use **`unknown`**.

The crucial difference:
- With `any`, TypeScript lets you call any method or access any property without checking.
- With `unknown`, TypeScript **blocks** every operation until you prove the data's type through *type narrowing*.

```typescript
// ❌ Unsafe: compiles without errors, but crashes at runtime
function processarDadosInseguro(dado: any) {
  return dado.usuario.nome.toUpperCase(); // TypeError if usuario is undefined
}

// ✅ Safe: the compiler forces you to validate before accessing
function processarDadosSeguro(dado: unknown): string {
  if (
    typeof dado === 'object' &&
    dado !== null &&
    'usuario' in dado &&
    typeof (dado as { usuario: unknown }).usuario === 'object'
  ) {
    const usuario = (dado as { usuario: { nome?: unknown } }).usuario;
    if (typeof usuario.nome === 'string') {
      return usuario.nome.toUpperCase();
    }
  }
  throw new Error('Payload with invalid format');
}
```

---

## 2. Boundary Validation with Zod (Runtime + Compile-Time)

TypeScript is completely erased during transpilation to JavaScript. This means TypeScript types **do not protect** your application against malformed network responses.

The professional solution is validating data at the entrance using runtime schemas that automatically infer static types:

```typescript
import { z } from 'zod';

// 1. Define the runtime validation contract
export const RespostaApiSchema = z.object({
  id: z.string().uuid(),
  txNome: z.string().min(2),
  vlProcedimento: z.number().positive(),
  stAtivo: z.boolean().default(true),
});

// 2. TypeScript infers the static type without duplicating code
export type RespostaApi = z.infer<typeof RespostaApiSchema>;

// 3. Hardened consumption function
async function buscarPaciente(id: string): Promise<RespostaApi> {
  const res = await fetch(`/api/pacientes/${id}`);
  const json: unknown = await res.json();

  // Throws a readable error if the API unexpectedly changes the contract
  return RespostaApiSchema.parse(json);
}
```

---

## 3. Branded Types (Nominal Typing)

By default, TypeScript uses a structural type system. This means two properties with the same primitive type are interchangeable, which leaves room for serious errors:

```typescript
type ClienteId = string;
type PedidoId = string;

function cancelarPedido(cliente: ClienteId, pedido: PedidoId) { /* ... */ }

const clienteId: ClienteId = "cli_123";
const pedidoId: PedidoId = "ped_456";

// The compiler silently accepts this! Error hard to trace:
cancelarPedido(pedidoId, clienteId);
```

We can create **Branded Types** to simulate nominal typing:

```typescript
type Brand<K, T> = K & { __brand: T };

type ClienteId = Brand<string, 'ClienteId'>;
type PedidoId = Brand<string, 'PedidoId'>;

const criarClienteId = (id: string) => id as ClienteId;
const criarPedidoId = (id: string) => id as PedidoId;

const cId = criarClienteId("cli_123");
const pId = criarPedidoId("ped_456");

// ❌ Immediate compile error: Type 'PedidoId' is not assignable to type 'ClienteId'
cancelarPedido(pId, cId);
```

---

## 4. Discriminated Unions for UI States

Avoid confusing states with multiple booleans (`isLoading`, `isError`, `data`). Use discriminated unions to guarantee the application never enters impossible states:

```typescript
type EstadoRequisicao<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; dados: T }
  | { status: 'error'; mensagem: string; codigoErro: number };

function renderizarConteudo(estado: EstadoRequisicao<string[]>) {
  switch (estado.status) {
    case 'idle':
      return null;
    case 'loading':
      return '<p>Loading...</p>';
    case 'error':
      return `<p class="erro">${estado.mensagem} (Code: ${estado.codigoErro})</p>`;
    case 'success':
      // Here TypeScript knows with absolute certainty that 'dados' exists
      return `<ul>${estado.dados.map(item => `<li>${item}</li>`).join('')}</ul>`;
  }
}
```

---

## Conclusion

Eradicating `any` and adopting strict typing with boundary validation is not theoretical perfectionism: it is the difference between an application that fails silently in production and a resilient system where **refactoring dozens of files is a calm, reliable task**.
