import { Bot, CheckCircle2, Eye, HelpCircle, ListChecks, Wrench } from "lucide-react";

export default function AgentTracePanel({ trace }) {
    if (!trace) return null;

    return (
        <section className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                    <Bot className="h-4 w-4" />
                </div>
                <div>
                    <h3 className="text-sm font-semibold text-slate-900">Agent Activity Trace</h3>
                    <p className="text-xs text-slate-500">
                        Live record of the agent&apos;s plan, tool calls, and observations
                    </p>
                </div>
            </div>

            {trace.understood && (
                <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                    <span className="font-semibold text-slate-900">What I understood: </span>
                    {trace.understood}
                </div>
            )}

            {trace.plan?.length > 0 && (
                <div className="mt-4">
                    <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <ListChecks className="h-3.5 w-3.5 text-indigo-600" />
                        Execution Plan
                    </h4>
                    <ol className="mt-2 space-y-1 text-xs text-slate-700">
                        {trace.plan.map((step, index) => (
                            <li key={index} className="flex items-start gap-2">
                                <span className="font-semibold text-indigo-600">{index + 1}.</span>
                                <span>{step}</span>
                            </li>
                        ))}
                    </ol>
                </div>
            )}

            {trace.steps?.length > 0 && (
                <div className="mt-4">
                    <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <Wrench className="h-3.5 w-3.5 text-indigo-600" />
                        Tool Calls &amp; Observations
                    </h4>
                    <div className="mt-2 space-y-2">
                        {trace.steps.map((item, idx) => (
                            <div
                                key={idx}
                                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                            >
                                <p className="font-semibold text-slate-900">
                                    Tool: <span className="text-indigo-700">{item.tool}</span>
                                </p>
                                {item.input && (
                                    <p className="mt-1 text-slate-600">
                                        <span className="font-medium">Input:</span> {item.input}
                                    </p>
                                )}
                                {item.observation && (
                                    <p className="mt-1 flex items-start gap-1.5 text-emerald-800">
                                        <Eye className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                        <span>
                                            <span className="font-medium">Observation:</span> {item.observation}
                                        </span>
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {trace.questions?.length > 0 && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <p className="flex items-center gap-1.5 font-semibold">
                        <HelpCircle className="h-4 w-4 text-amber-600" />
                        Missing / Uncertain Details
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5">
                        {trace.questions.map((q, idx) => (
                            <li key={idx}>{q}</li>
                        ))}
                    </ul>
                </div>
            )}

            {trace.finalResult && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>
                        <strong>Final Result:</strong> {trace.finalResult}
                    </span>
                </div>
            )}
        </section>
    );
}