import OpenAI from 'openai';
import db from '@/lib/db';
import { InsightType } from '@prisma/client';

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY ?? '' });
}

const INSIGHTS_SYSTEM_PROMPT = `You are an audience analytics advisor for a content creator.
Given structured data about audience interactions, growth, and engagement, generate actionable insights.

Return a JSON object with an "insights" array. Each insight has:
- type: One of UNRESPONDED, GROWTH_TREND, ENGAGEMENT_SPIKE, PURCHASE_SIGNAL, CHURN_RISK, SEGMENT_GROWTH, TOP_SUPPORTER
- title: A concise, attention-grabbing title (under 80 chars)
- description: A 1-3 sentence natural language explanation with specific numbers
- priority: Integer 1-10 (10 = most urgent)

Focus on actionable, specific observations. Reference real data points. Do not fabricate numbers.`;

interface InsightData {
  type: InsightType;
  title: string;
  description: string;
  priority: number;
}

interface UnrespondedSummary {
  memberId: string;
  displayName: string | null;
  canonicalUsername: string | null;
  interactionCount: number;
  latestContent: string | null;
  latestPlatform: string;
  latestTimestamp: Date;
}

interface TopSupporterSummary {
  memberId: string;
  displayName: string | null;
  canonicalUsername: string | null;
  score: number;
  tier: string;
  totalInteractions: number;
  hasUnresponded: boolean;
}

export class InsightsEngine {
  async generateDailyInsights(creatorId: string) {
    const [unresponded, growthData, topSupporters, purchaseSignals, churnRisks] =
      await Promise.all([
        this.getUnrespondedInteractions(creatorId),
        this.getAudienceGrowthTrends(creatorId),
        this.getTopSupporters(creatorId),
        this.getPurchaseSignals(creatorId),
        this.getChurnRisks(creatorId),
      ]);

    const analyticsPayload = {
      unresponded: {
        count: unresponded.length,
        members: unresponded.slice(0, 10).map((m) => ({
          name: m.displayName ?? m.canonicalUsername ?? 'Unknown',
          interactions: m.interactionCount,
          latestContent: m.latestContent?.slice(0, 200),
          platform: m.latestPlatform,
          daysSince: Math.floor(
            (Date.now() - m.latestTimestamp.getTime()) / (1000 * 60 * 60 * 24)
          ),
        })),
      },
      growth: growthData,
      topSupporters: topSupporters.slice(0, 10).map((s) => ({
        name: s.displayName ?? s.canonicalUsername ?? 'Unknown',
        score: s.score,
        tier: s.tier,
        totalInteractions: s.totalInteractions,
        hasUnresponded: s.hasUnresponded,
      })),
      purchaseSignals: {
        count: purchaseSignals.length,
        members: purchaseSignals.slice(0, 5).map((m) => ({
          name: m.displayName ?? m.canonicalUsername ?? 'Unknown',
          platform: m.platform,
        })),
      },
      churnRisks: {
        count: churnRisks.length,
        members: churnRisks.slice(0, 5).map((m) => ({
          name: m.displayName ?? m.canonicalUsername ?? 'Unknown',
          daysSinceLastSeen: Math.floor(
            (Date.now() - m.lastSeenAt.getTime()) / (1000 * 60 * 60 * 24)
          ),
          totalInteractions: m.totalInteractions,
        })),
      },
    };

    const completion = await getOpenAI().chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: INSIGHTS_SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Generate insights from this audience data:\n${JSON.stringify(analyticsPayload, null, 2)}`,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.4,
      max_tokens: 2000,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from OpenAI');
    }

    const parsed = JSON.parse(content) as { insights: InsightData[] };
    const validTypes = new Set<string>(Object.values(InsightType));

    const validInsights = parsed.insights.filter(
      (i) => validTypes.has(i.type) && i.title && i.description
    );

    const createdInsights = await Promise.all(
      validInsights.map((insight) =>
        db.insight.create({
          data: {
            creatorId,
            type: insight.type,
            title: insight.title,
            description: insight.description,
            priority: Math.min(10, Math.max(1, insight.priority)),
            data: analyticsPayload,
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          },
        })
      )
    );

    return createdInsights;
  }

  private async getUnrespondedInteractions(
    creatorId: string
  ): Promise<UnrespondedSummary[]> {
    const membersWithUnresponded = await db.audienceMember.findMany({
      where: {
        creatorId,
        interactions: {
          some: {
            isCreatorResponse: false,
            replies: {
              none: {
                isCreatorResponse: true,
              },
            },
          },
        },
      },
      include: {
        interactions: {
          where: {
            isCreatorResponse: false,
            replies: {
              none: {
                isCreatorResponse: true,
              },
            },
          },
          orderBy: { platformTimestamp: 'desc' },
          take: 1,
        },
        _count: {
          select: {
            interactions: {
              where: {
                isCreatorResponse: false,
                replies: {
                  none: {
                    isCreatorResponse: true,
                  },
                },
              },
            },
          },
        },
      },
      take: 50,
    });

    return membersWithUnresponded.map((member) => ({
      memberId: member.id,
      displayName: member.displayName,
      canonicalUsername: member.canonicalUsername,
      interactionCount: member._count.interactions,
      latestContent: member.interactions[0]?.content ?? null,
      latestPlatform: member.interactions[0]?.platform ?? 'YOUTUBE',
      latestTimestamp:
        member.interactions[0]?.platformTimestamp ?? member.lastSeenAt,
    }));
  }

  private async getAudienceGrowthTrends(creatorId: string) {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(
      now.getTime() - 14 * 24 * 60 * 60 * 1000
    );

    const [recentCount, previousCount, totalCount] = await Promise.all([
      db.audienceMember.count({
        where: {
          creatorId,
          firstSeenAt: { gte: sevenDaysAgo },
        },
      }),
      db.audienceMember.count({
        where: {
          creatorId,
          firstSeenAt: { gte: fourteenDaysAgo, lt: sevenDaysAgo },
        },
      }),
      db.audienceMember.count({
        where: { creatorId },
      }),
    ]);

    const growthRate =
      previousCount > 0
        ? ((recentCount - previousCount) / previousCount) * 100
        : recentCount > 0
          ? 100
          : 0;

    return {
      newMembersLast7Days: recentCount,
      newMembersPrevious7Days: previousCount,
      growthRatePercent: Math.round(growthRate * 10) / 10,
      totalMembers: totalCount,
    };
  }

  private async getTopSupporters(
    creatorId: string
  ): Promise<TopSupporterSummary[]> {
    const topMembers = await db.relationshipScore.findMany({
      where: {
        audienceMember: { creatorId },
      },
      orderBy: { score: 'desc' },
      take: 20,
      include: {
        audienceMember: {
          include: {
            interactions: {
              where: {
                isCreatorResponse: false,
                replies: {
                  none: {
                    isCreatorResponse: true,
                  },
                },
              },
              take: 1,
            },
          },
        },
      },
    });

    return topMembers.map((rs) => ({
      memberId: rs.audienceMemberId,
      displayName: rs.audienceMember.displayName,
      canonicalUsername: rs.audienceMember.canonicalUsername,
      score: rs.score,
      tier: rs.tier,
      totalInteractions: rs.audienceMember.totalInteractions,
      hasUnresponded: rs.audienceMember.interactions.length > 0,
    }));
  }

  private async getPurchaseSignals(creatorId: string) {
    const recentPurchases = await db.interaction.findMany({
      where: {
        creatorId,
        interactionType: { in: ['PURCHASE', 'SUPER_CHAT', 'MEMBERSHIP'] },
        platformTimestamp: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        },
      },
      include: {
        audienceMember: {
          select: {
            displayName: true,
            canonicalUsername: true,
          },
        },
      },
      orderBy: { platformTimestamp: 'desc' },
      take: 20,
    });

    return recentPurchases.map((i) => ({
      displayName: i.audienceMember.displayName,
      canonicalUsername: i.audienceMember.canonicalUsername,
      platform: i.platform,
      type: i.interactionType,
      timestamp: i.platformTimestamp,
    }));
  }

  private async getChurnRisks(creatorId: string) {
    const thirtyDaysAgo = new Date(
      Date.now() - 30 * 24 * 60 * 60 * 1000
    );

    const atRiskMembers = await db.audienceMember.findMany({
      where: {
        creatorId,
        lastSeenAt: { lt: thirtyDaysAgo },
        totalInteractions: { gte: 5 },
      },
      orderBy: { totalInteractions: 'desc' },
      take: 20,
      select: {
        id: true,
        displayName: true,
        canonicalUsername: true,
        lastSeenAt: true,
        totalInteractions: true,
      },
    });

    return atRiskMembers;
  }
}

export const insightsEngine = new InsightsEngine();
