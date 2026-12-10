import { api } from "./api";

// Asks the backend for signed PayU form fields, then sends the browser to PayU's payment page
export async function startPayuPayment(orderId: string) {
  const { action, params } = await api<{ action: string; params: Record<string, string> }>(
    "/api/payments/payu/initiate",
    { method: "POST", body: JSON.stringify({ orderId }) }
  );

  const form = document.createElement("form");
  form.method = "POST";
  form.action = action;
  Object.entries(params).forEach(([name, value]) => {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  });
  document.body.appendChild(form);
  form.submit();
}