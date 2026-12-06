import {contentAdminId} from "@/lib/content-admin";
import {isDemoEnabled} from "@/lib/demo-policy";
import {ContentEditor} from "@/components/ContentEditor";
export const dynamic="force-dynamic";
export default async function ContentPage(){
 if(!isDemoEnabled()||!await contentAdminId())return <main className="p-8"><h1>دسترسی مدیریت لازم است</h1><a href="/">بازگشت</a></main>;
 return <ContentEditor/>;
}
