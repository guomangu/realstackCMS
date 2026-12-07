import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type TaskRun={id:string;name:string;status:string;createdAt?:string;output?:string};
export const listAdminTasks=(s:string)=>cmsGet<{items:TaskRun[]}>(p(`admin/sites/${e(s)}/task-runner/tasks`));
export const createAdminTask=(s:string,b:unknown)=>cmsSend<TaskRun>('POST',p(`admin/sites/${e(s)}/task-runner/tasks`),b);
export const runAdminTask=(s:string,id:string)=>cmsSend<unknown>('POST',p(`admin/sites/${e(s)}/task-runner/tasks/${e(id)}/run`));
export const listAdminTaskRuns=(s:string)=>cmsGet<{items:TaskRun[]}>(p(`admin/sites/${e(s)}/task-runner/runs`));
export const getPublicTaskStatus=(s:string,id:string)=>cmsGet<TaskRun>(p(`render/${e(s)}/task-runner/tasks/${e(id)}`));
