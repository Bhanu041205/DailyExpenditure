import { describe, expect, it } from "vitest";
import { z } from "zod";

const expense=z.object({
 title:z.string().trim().min(1).max(120),
 category:z.enum(["Food","Transport","Entertainment","Shopping","Utilities","Health","Education","Housing","Personal","Other"]),
 amount:z.coerce.number().positive().finite(),
 currency:z.string().regex(/^[A-Z]{3}$/).default("INR"),
 date:z.coerce.date(),
});

describe("expense input validation",()=>{
 it("accepts a valid INR expense",()=>{
  expect(expense.safeParse({title:" Lunch ",category:"Food",amount:"42.50",date:"2026-12-03"}).success).toBe(true);
 });
 it("rejects zero and negative amounts",()=>{
  expect(expense.safeParse({title:"Lunch",category:"Food",amount:0,date:"2026-12-03"}).success).toBe(false);
  expect(expense.safeParse({title:"Lunch",category:"Food",amount:-1,date:"2026-12-03"}).success).toBe(false);
 });
 it("rejects categories outside the supported list",()=>{
  expect(expense.safeParse({title:"Lunch",category:"Uncategorized",amount:42,date:"2026-12-03"}).success).toBe(false);
 });
 it("trims titles and defaults currency to INR",()=>{
  const result=expense.parse({title:"  Lunch  ",category:"Food",amount:42,date:"2026-12-03"});
  expect(result.title).toBe("Lunch");expect(result.currency).toBe("INR");
 });
});
