import {randomUUID} from 'node:crypto'
export type Course={id:string;siteId:string;slug:string;title:string;description?:string|null;status:'draft'|'published'}
export type Lesson={id:string;siteId:string;courseId:string;slug:string;title:string;bodyMarkdown:string;sortOrder:number;quizJson:{question:string;options?:string[];answer:string}[]}
export type Enrollment={id:string;siteId:string;courseId:string;studentEmail:string;completedLessons:string[];quizScores:Record<string,number>;progressPct:number;completedAt?:Date|null}
export interface CourseStore{listCourses(siteId:string):Promise<Course[]>;listEnrollments(siteId:string):Promise<Enrollment[]>;upsertCourse(c:Course):Promise<Course>;addLesson(l:Lesson):Promise<Lesson>;listLessons(courseId:string):Promise<Lesson[]>;enroll(siteId:string,courseId:string,email:string):Promise<Enrollment>;completeLessonAndQuiz(siteId:string,courseId:string,email:string,lessonId:string,answers:string[]):Promise<Enrollment>;getEnrollment(siteId:string,courseId:string,email:string):Promise<Enrollment|null>}
export class InMemoryCourseStore implements CourseStore{
 courses:Course[]=[];lessons:Lesson[]=[];enrollments:Enrollment[]=[]
 async listCourses(s:string){return this.courses.filter(x=>x.siteId===s)}
 async listEnrollments(s:string){return this.enrollments.filter(x=>x.siteId===s)}
 async upsertCourse(c:Course){this.courses=this.courses.filter(x=>x.siteId!==c.siteId||x.slug!==c.slug);this.courses.push(c);return c}
 async addLesson(l:Lesson){this.lessons.push(l);return l}
 async listLessons(id:string){return this.lessons.filter(x=>x.courseId===id).sort((a,b)=>a.sortOrder-b.sortOrder)}
 async enroll(siteId:string,courseId:string,email:string){let e=await this.getEnrollment(siteId,courseId,email);if(!e){e={id:randomUUID(),siteId,courseId,studentEmail:email,completedLessons:[],quizScores:{},progressPct:0};this.enrollments.push(e)}return e}
 async getEnrollment(s:string,c:string,email:string){return this.enrollments.find(x=>x.siteId===s&&x.courseId===c&&x.studentEmail===email)??null}
 async completeLessonAndQuiz(s:string,c:string,email:string,id:string,answers:string[]){const e=await this.enroll(s,c,email),l=this.lessons.find(x=>x.siteId===s&&x.courseId===c&&x.id===id);if(!l)throw Error('Lesson not found');const score=l.quizJson.length?Math.round(l.quizJson.filter((q,i)=>q.answer===answers[i]).length/l.quizJson.length*100):100;e.quizScores[id]=score;if(score>=70&&!e.completedLessons.includes(id))e.completedLessons.push(id);const total=this.lessons.filter(x=>x.courseId===c).length;e.progressPct=total?Math.round(e.completedLessons.length/total*100):0;if(e.progressPct===100)e.completedAt=new Date();return e}
}
