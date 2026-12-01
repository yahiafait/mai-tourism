import {z} from 'zod'

export const submissionSchema=z.object({
 name:z.string().trim().min(2).max(100),
 email:z.string().trim().email().max(254),
 phone:z.string().regex(/^[+0-9 ().-]{7,30}$/),
 message:z.string().trim().min(5).max(4000),
 consent:z.boolean().optional(),
 website:z.string().optional()
})
export const contactSubmissionSchema=submissionSchema.refine(values=>values.consent===true,{path:['consent'],message:'Votre accord est nécessaire.'})
export type Submission=z.infer<typeof submissionSchema>
