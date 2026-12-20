export const TOOLS = [
  {
    type: "function",
    function: {
      name: "get_weather",
      description: "Current weather for a city",
      parameters: {
        type: "object",
        properties: { city: { type: "string" }, unit: { type: "string", enum: ["celsius", "fahrenheit"] } },
        required: ["city", "unit"],
      },
    },
  },
];

export const toolCall = {
  id: "tool-call",
  suite: "a",
  attempts: 1,
  maxTokens: 3000,
  tools: TOOLS,
  messages: () => [
    { role: "user", content: "What is the current weather in Kolkata? Use the get_weather tool with unit celsius." },
  ],
  grade: (rec) => {
    const call = rec.toolCalls?.[0];
    if (!call) return { pass: false, detail: `no tool call (finish=${rec.finish ?? "none"})` };
    let args = null;
    try {
      args = JSON.parse(call.function.arguments);
    } catch {
      return { pass: false, detail: "arguments were not valid JSON" };
    }
    const ok =
      call.function.name === "get_weather" &&
      typeof args.city === "string" &&
      /kolkata/i.test(args.city) &&
      args.unit === "celsius";
    return { pass: ok, detail: `${call.function.name}(${JSON.stringify(args)})` };
  },
};
