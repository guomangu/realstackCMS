import{TaskRunnerStore}from'./task-runner-store.js'
export class TaskRunnerPgStore extends TaskRunnerStore { constructor(readonly db:any){super()} }
