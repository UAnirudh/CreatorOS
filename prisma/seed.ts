import { PrismaClient, Platform, InteractionType, RelationshipTier } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const passwordHash = await bcrypt.hash('demo123456', 12)

  const user = await prisma.user.upsert({
    where: { email: 'demo@creatoros.app' },
    update: {},
    create: {
      email: 'demo@creatoros.app',
      name: 'Demo Creator',
      passwordHash,
      emailVerified: new Date(),
      creatorProfile: {
        create: {
          displayName: 'Demo Creator',
          bio: 'A demo creator account for testing CreatorOS',
          onboarded: true,
          plan: 'FREE',
        },
      },
    },
    include: { creatorProfile: true },
  })

  const creatorId = user.creatorProfile!.id

  const audienceData = [
    { canonicalUsername: 'techfan42', displayName: 'Tech Fan 42', interactions: 45, tier: RelationshipTier.SUPERFAN },
    { canonicalUsername: 'robotics_lover', displayName: 'Robotics Lover', interactions: 32, tier: RelationshipTier.CORE_COMMUNITY },
    { canonicalUsername: 'ai_enthusiast', displayName: 'AI Enthusiast', interactions: 28, tier: RelationshipTier.CORE_COMMUNITY },
    { canonicalUsername: 'coder_jane', displayName: 'Jane the Coder', interactions: 15, tier: RelationshipTier.ENGAGED_SUPPORTER },
    { canonicalUsername: 'startup_steve', displayName: 'Startup Steve', interactions: 12, tier: RelationshipTier.ENGAGED_SUPPORTER },
    { canonicalUsername: 'casual_viewer_1', displayName: 'Mark W.', interactions: 3, tier: RelationshipTier.CASUAL_VIEWER },
    { canonicalUsername: 'curious_cat', displayName: 'Curious Cat', interactions: 8, tier: RelationshipTier.ENGAGED_SUPPORTER },
    { canonicalUsername: 'ml_researcher', displayName: 'ML Researcher', interactions: 22, tier: RelationshipTier.CORE_COMMUNITY },
  ]

  for (const data of audienceData) {
    const member = await prisma.audienceMember.upsert({
      where: { creatorId_canonicalUsername: { creatorId, canonicalUsername: data.canonicalUsername } },
      update: {},
      create: {
        creatorId,
        canonicalUsername: data.canonicalUsername,
        displayName: data.displayName,
        totalInteractions: data.interactions,
        platforms: JSON.stringify([Platform.YOUTUBE]),
        firstSeenAt: new Date(Date.now() - Math.random() * 180 * 24 * 60 * 60 * 1000),
        lastSeenAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
      },
    })

    const score = Math.min(100, Math.floor(data.interactions * 2.5 + Math.random() * 10))
    await prisma.relationshipScore.upsert({
      where: { audienceMemberId: member.id },
      update: {},
      create: {
        audienceMemberId: member.id,
        score,
        tier: data.tier,
        interactionCount: data.interactions,
        recencyBoost: Math.random() * 20,
        engagementDepth: Math.random() * 30,
        creatorResponses: Math.floor(data.interactions * 0.3),
      },
    })

    const comments = [
      'This is amazing content! Keep it up!',
      'When is the next robotics video coming out?',
      'Can you do a tutorial on transformer models?',
      'I built something similar, would love to share!',
      'This helped me so much with my project.',
      'Your explanation of neural networks was the best I have seen.',
      'Do you offer consulting? I have a startup idea.',
      'Subscribed! Your content is top tier.',
    ]

    const numInteractions = Math.min(3, data.interactions)
    for (let i = 0; i < numInteractions; i++) {
      await prisma.interaction.create({
        data: {
          creatorId,
          audienceMemberId: member.id,
          platform: Platform.YOUTUBE,
          interactionType: InteractionType.COMMENT,
          content: comments[Math.floor(Math.random() * comments.length)],
          platformTimestamp: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        },
      })
    }

    await prisma.audienceMemory.upsert({
      where: { id: `seed-memory-${member.id}` },
      update: {},
      create: {
        id: `seed-memory-${member.id}`,
        audienceMemberId: member.id,
        summary: `${data.displayName} is a ${data.tier === RelationshipTier.SUPERFAN ? 'highly engaged superfan' : data.tier === RelationshipTier.CORE_COMMUNITY ? 'core community member' : 'regular viewer'} who frequently engages with technical content.`,
        interests: ['technology', 'AI', 'robotics'],
        traits: data.interactions > 20 ? ['technical', 'engaged', 'supportive'] : ['curious', 'occasional'],
        confidenceScore: Math.min(0.95, data.interactions * 0.02 + 0.3),
      },
    })
  }

  await prisma.insight.createMany({
    data: [
      {
        creatorId,
        type: 'UNRESPONDED',
        title: '5 messages need your attention',
        description: 'You have 5 interactions from engaged supporters that have not received a reply in the last 7 days.',
        priority: 2,
      },
      {
        creatorId,
        type: 'GROWTH_TREND',
        title: 'AI content audience growing fast',
        description: 'Audience members interested in AI topics have grown 34% this month. Consider creating more AI-focused content.',
        priority: 1,
      },
      {
        creatorId,
        type: 'TOP_SUPPORTER',
        title: 'Tech Fan 42 is becoming a superfan',
        description: 'Tech Fan 42 has commented 45 times and engages with nearly every video. Consider a personal shoutout.',
        priority: 1,
      },
    ],
  })

  const tags = ['AI Enthusiast', 'Robotics', 'Startup Founder', 'Student', 'Developer']
  for (const tagName of tags) {
    await prisma.audienceTag.upsert({
      where: { creatorId_name: { creatorId, name: tagName } },
      update: {},
      create: { creatorId, name: tagName },
    })
  }

  console.log('Seed complete.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
