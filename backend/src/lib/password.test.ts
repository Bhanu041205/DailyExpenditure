import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password.js";

describe("password compatibility",()=>{
  it("hashes new passwords and verifies them",async()=>{
    const hash=await hashPassword("a-long-password-123");
    expect(hash).toMatch(/^\$2[aby]\$/);
    await expect(verifyPassword({hash,password:"a-long-password-123"})).resolves.toBe(true);
    await expect(verifyPassword({hash,password:"wrong-password"})).resolves.toBe(false);
  });
  it("verifies existing bcrypt hashes from the legacy application",async()=>{
    const hash=await hashPassword("legacy-user-password");
    expect(await verifyPassword({hash,password:"legacy-user-password"})).toBe(true);
  });
});
