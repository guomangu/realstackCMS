import {eq,and} from 'drizzle-orm';import {cmsCourses,cmsLessons,cmsEnrollments} from '../../db/schema-courses.js';import {InMemoryCourseStore,type CourseStore,type Course,type Lesson,type Enrollment} from './course-store.js'
export class PgCourseStore implements CourseStore{
 constructor(private db:any){}
 async listCourses(s:string):Promise<Course[]>{return this.db.select().from(cmsCourses).where(eq(cmsCourses.siteId,s))}
 async listEnrollments(s:string):Promise<Enrollment[]>{return this.db.select().from(cmsEnrollments).where(eq(cmsEnrollments.siteId,s))}
 async upsertCourse(c:Course):Promise<Course>{const old=await this.db.select().from(cmsCourses).where(and(eq(cmsCourses.siteId,c.siteId),eq(cmsCourses.slug,c.slug)));if(old[0])return(await this.db.update(cmsCourses).set(c).where(eq(cmsCourses.id,old[0].id)).returning())[0];return(await this.db.insert(cmsCourses).values(c).returning())[0]}
 async addLesson(l:Lesson):Promise<Lesson>{return(await this.db.insert(cmsLessons).values(l).returning())[0]}
 async listLessons(id:string):Promise<Lesson[]>{return this.db.select().from(cmsLessons).where(eq(cmsLessons.courseId,id)).orderBy(cmsLessons.sortOrder)}
 async enroll(siteId:string,courseId:string,email:string):Promise<Enrollment>{const e=await this.getEnrollment(siteId,courseId,email);if(e)return e;return(await this.db.insert(cmsEnrollments).values({siteId,courseId,studentEmail:email}).returning())[0]}
 async getEnrollment(s:string,c:string,email:string):Promise<Enrollment|null>{return(await this.db.select().from(cmsEnrollments).where(and(eq(cmsEnrollments.siteId,s),eq(cmsEnrollments.courseId,c),eq(cmsEnrollments.studentEmail,email))))[0]??null}
 async completeLessonAndQuiz(s:string,c:string,email:string,id:string,answers:string[]):Promise<Enrollment>{const memory=new InMemoryCourseStore();memory.lessons=await this.listLessons(c);memory.enrollments=[await this.enroll(s,c,email)];const e=await memory.completeLessonAndQuiz(s,c,email,id,answers);return(await this.db.update(cmsEnrollments).set(e).where(eq(cmsEnrollments.id,e.id)).returning())[0]}
}
