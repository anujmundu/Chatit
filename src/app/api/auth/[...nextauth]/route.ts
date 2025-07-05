// import NextAuth from "next-auth";
// import EmailProvider from "next-auth/providers/email";
// import { PrismaAdapter } from "@next-auth/prisma-adapter";
// import prisma from "@/lib/prisma";

// const handler = NextAuth({
//   adapter: PrismaAdapter(prisma),
//   providers: [
//     EmailProvider({
//       server: process.env.EMAIL_SERVER!,
//       from: process.env.EMAIL_FROM!,
//     }),
//   ],
//   callbacks: {
//     async signIn({ user }) {
//       if (user.isVerified === false) return false;
//       return true;
//     },
//     async session({ session, user }) {
//       if (user) {
//         session.user.isVerified = user.isVerified;
//       }
//       return session;
//     },
//   },
//   events: {
//     async createUser({ user }) {
//       await prisma.user.update({ where: { id: user.id }, data: { isVerified: false } });
//     },
//   },
//   pages: {
//     signIn: "/auth/signin",
//     verifyRequest: "/auth/verify-request",
//   },
// });

// export { handler as GET, handler as POST };
