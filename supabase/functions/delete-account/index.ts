import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const reply = (status: number, body: object) => Response.json(body,{status,headers});

Deno.serve(async request => {
  if (request.method === "OPTIONS") return new Response(null,{headers});
  if (request.method !== "POST") return reply(405,{error:"Method not allowed"});
  try {
    const token = request.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) return reply(401,{error:"Session requise"});
    const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {auth:{persistSession:false}});
    const {data:{user},error} = await client.auth.getUser(token);
    if (error || !user) return reply(401,{error:"Session invalide"});
    const {confirmation,reason} = await request.json();
    if (confirmation !== "SUPPRIMER" || !["","unused","privacy","technical","other"].includes(reason)) return reply(400,{error:"Confirmation requise"});
    const bucket = client.storage.from("profile-photos");
    async function fichiers(prefix: string): Promise<string[]> {
      const paths: string[] = [];
      for (let offset=0;;offset+=100) {
        const {data,error} = await bucket.list(prefix,{limit:100,offset,sortBy:{column:"name",order:"asc"}});
        if (error) throw error;
        for (const item of data) {
          const path = prefix + "/" + item.name;
          if (item.id) paths.push(path); else paths.push(...await fichiers(path));
        }
        if (data.length < 100) return paths;
      }
    }
    const paths = await fichiers(user.id);
    for (let i=0;i<paths.length;i+=100) {
      const {error} = await bucket.remove(paths.slice(i,i+100));
      if (error) throw error;
    }
    const {error: deletion} = await client.auth.admin.deleteUser(user.id);
    if (deletion) throw deletion;
    if (reason) console.info("account_deleted",reason);
    return reply(200,{deleted:true});
  } catch {
    return reply(500,{error:"Suppression indisponible"});
  }
});
