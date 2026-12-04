import Product from "../models/Product.js";
import Task from "../models/Task.js";
import { notifyAdmins, notifyUser, publishAutomationEvent, processAutomationOutbox } from "../services/automation.js";

let running = false;
export async function runAutomationChecks() {
  if (running || process.env.AUTOMATION_ENABLED === "false") return;
  running = true;
  try {
    await processAutomationOutbox();
    const now = new Date();
    const day = now.toISOString().slice(0, 10);
    const [lowStock, expiring, dueTasks] = await Promise.all([
      Product.find({ active: true, $expr: { $lte: ["$quantity", "$minStock"] } }).select("name sku quantity minStock warehouse").limit(200),
      Product.find({ active: true, expiryDate: { $gte: now, $lte: new Date(now.getTime() + 30 * 86400000) } }).select("name sku expiryDate warehouse").limit(200),
      Task.find({ status: { $in: ["pending", "in_progress"] }, assignedTo: { $ne: null }, dueDate: { $gte: now, $lte: new Date(now.getTime() + 24 * 3600000) } }).select("title dueDate assignedTo").limit(200)
    ]);
    for (const p of lowStock) await notifyAdmins({ type: "low_stock", title: `Low stock: ${p.name}`, message: `${p.name} (${p.sku}) has ${p.quantity} units remaining; minimum stock is ${p.minStock}.`, metadata: { productId: String(p._id), sku: p.sku }, dedupeKey: `low-stock-${p._id}-${day}` });
    for (const p of expiring) {
      const daysLeft = Math.max(0, Math.ceil((new Date(p.expiryDate).getTime() - now.getTime()) / 86400000));
      const milestone = daysLeft <= 1 ? "1d" : daysLeft <= 7 ? "7d" : "30d";
      await notifyAdmins({ type: "expiry", title: `Expiry approaching: ${p.name}`, message: `${p.name} (${p.sku}) is due to expire on ${new Date(p.expiryDate).toLocaleDateString()} (${daysLeft} day(s) remaining).`, metadata: { productId: String(p._id), sku: p.sku, daysLeft }, dedupeKey: `expiry-${p._id}-${milestone}` });
    }
    for (const task of dueTasks) await notifyUser({ userId: task.assignedTo, type: "task_reminder", title: `Task due soon: ${task.title}`, message: `Your task “${task.title}” is due ${new Date(task.dueDate).toLocaleString()}.`, metadata: { taskId: String(task._id) }, dedupeKey: `task-reminder-${task._id}-${day}` });
    await publishAutomationEvent({ eventKey: `scheduled-inventory-check-${day}`, event: "scheduled.inventory-check", data: { lowStock: lowStock.length, expiring: expiring.length, dueTasks: dueTasks.length } });
  } catch (error) {
    console.error("Automation check failed:", error.message);
  } finally { running = false; }
}
export function startAutomationJobs() {
  runAutomationChecks();
  const timer = setInterval(runAutomationChecks, 5 * 60 * 1000);
  timer.unref?.();
  console.log("InventreXX notification and automation checks enabled (5-minute interval)");
}
