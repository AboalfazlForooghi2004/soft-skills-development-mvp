import {db} from "@/db";
import {users} from "@/db/schema";
import {eq} from "drizzle-orm";
import {currentDemoUser} from "@/lib/demo-session";
export async function contentAdminId(){
 const id=await currentDemoUser();
 if(!id)return null;
 const allowed=(process.env.ROOYESH_DEMO_CONTENT_ADMIN_PHONES??"").split(",").map(s=>s.trim()).filter(s=>/^0900000\d{4}$/.test(s));
 if(!allowed.length)return null;
 const [user]=await db.select({phone:users.phone}).from(users).where(eq(users.id,id));
 return user&&allowed.includes(user.phone)?id:null;
}
