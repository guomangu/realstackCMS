import { cmsGet,cmsSend } from './client-base';
const e=encodeURIComponent,p=(s:string)=>`/api/v1/${s}`;
export type Course={id:string;title:string;description?:string;priceCents?:number};
export const listPublicCourses=(slug:string)=>cmsGet<{items:Course[]}>(p(`render/${e(slug)}/courses`));
export const enrollPublicCourse=(slug:string,id:string,body?:unknown)=>cmsSend<unknown>('POST',p(`render/${e(slug)}/courses/${e(id)}/enroll`),body);
export const listAdminCourses=(slug:string)=>cmsGet<{items:Course[]}>(p(`admin/sites/${e(slug)}/courses`));
export const upsertAdminCourse=(slug:string,body:unknown)=>cmsSend<Course>('POST',p(`admin/sites/${e(slug)}/courses`),body);
export const listAdminEnrollments=(slug:string)=>cmsGet<{items:{id:string;courseTitle:string;email:string}[]}>(p(`admin/sites/${e(slug)}/courses/enrollments`));
