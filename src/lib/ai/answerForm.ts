/**
 * AIFORM-01 (2026-12-07) — AN ANSWER ON A FORM: a paid call's answer comes back as the input Claude fills in on one form — a tool,
 * forced — and never as text, so nothing can be wrapped around it.
 *
 *   AnswerForm          a form: a custom tool, with its name, its description and its input_schema.
 *   formCall(form)      the one way a writer asks for its form: the one form, and a toolChoice forcing it by name — spread into
 *                       recordUsage's input (src/lib/ai/recordUsage.ts, tools and toolChoice).
 *   formAnswerOf(…)     the form's input, as it came, when exactly one tool use of the reply is named the form's name — else refused
 *                       by name: none, another name, or more than one. Never repaired; the reply's text is never read.
 *   REPLY_CUT_WORDS     what a reply cut at its limit is answered with: a part of a form, never read.
 *
 * src/lib/ai/generateProjectTasks.ts forces its own form the same way (its tool, a toolChoice naming it, the input read by name).
 * PURE: no client, no request — the SDK is imported for its types alone.
 */
import type Anthropic from '@anthropic-ai/sdk';

/** A form a reply is filled in on: a custom tool, with its name, its description and its input_schema. */
export interface AnswerForm extends Anthropic.Tool {
  readonly name: string;
  readonly description: string;
  readonly input_schema: Anthropic.Tool.InputSchema;
}

/** The one way a writer asks for its form — spread into recordUsage's input: the one form, and a toolChoice forcing it by name. */
export function formCall(form: AnswerForm): { tools: Anthropic.Tool[]; toolChoice: Anthropic.ToolChoiceTool } {
  return { tools: [form], toolChoice: { type: 'tool', name: form.name } };
}

/** A reply's form: its input as it came, or why not, by name. */
export type FormAnswer = { readonly ok: true; readonly value: unknown } | { readonly ok: false; readonly why: string };

/**
 * The form's input, as it came, when the reply holds exactly one tool use and it is named the form's name. Otherwise refused by name,
 * never repaired: no tool use at all (recordUsage hands none as undefined); one of another name; or the form filled in more than once.
 */
export function formAnswerOf(toolUses: readonly { readonly name: string; readonly input: unknown }[] | undefined, form: AnswerForm): FormAnswer {
  if (toolUses === undefined || toolUses.length === 0) return { ok: false, why: `the reply did not fill in the form ${form.name}` };
  const other = toolUses.find((use) => use.name !== form.name);
  if (other !== undefined) return { ok: false, why: `the reply filled in ${other.name}, not the form ${form.name}` };
  if (toolUses.length > 1) return { ok: false, why: `the reply filled in the form ${form.name} ${toolUses.length} times` };
  return { ok: true, value: toolUses[0].input };
}

/** A reply cut at its limit (max_tokens): a part of a form, never read — said in the days route's words, typed here once. */
export const REPLY_CUT_WORDS = 'the reply was cut at its limit (max_tokens) — nothing is kept';
