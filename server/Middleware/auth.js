import { clerkClient } from "@clerk/express";



let demoFreeUsage = 0;

export const auth = async (req, res, next)=>{
    try {
        if (req.headers['x-demo-mode'] === 'true') {
            req.demoUserId = 'demo_user';
            req.plan = req.headers['x-demo-plan'] === 'premium' ? 'premium' : 'free';
            req.free_usage = demoFreeUsage;
            return next();
        }

        const { userId, has } = req.auth();
        const hasPremiumPlan = (await has({plan: 'fees'})) || (await has({plan: 'premium'}));

        const user= await clerkClient.users.getUser(userId);

        req.plan = hasPremiumPlan ? 'premium' : 'free';
        req.free_usage = user.privateMetadata?.free_usage ?? 0;

        next()
    } catch(error) {
        res.json({ success: false, message: error.message})
    }
}

export const incrementDemoUsage = () => {
    demoFreeUsage += 1;
}