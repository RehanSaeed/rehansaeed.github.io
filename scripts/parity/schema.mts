export interface ISchemaImage {
    /** Schema.org type identifying this entity. */
    "@type": "ImageObject";
    /** URL identifying the referenced resource. */
    url: string;
    /** Image width in pixels. */
    width: number | string;
    /** Image height in pixels. */
    height: number | string;
    /** Caption describing the image. */
    caption?: string;
    /** Legacy image caption. */
    alternativeHeadline?: string;
}

interface IReference {
    /** Stable identifier used to reference this entity. */
    "@id": string;
}

interface IGraphNode extends IReference {
    /** Display name of the entity. */
    name?: string;
    /** URL identifying the referenced resource. */
    url?: string;
}

export type SchemaNode =
    | (IGraphNode & {
          /** Schema.org type identifying this entity. */
          "@type": "Person";
      })
    | (IGraphNode & {
          /** Schema.org type identifying this entity. */
          "@type": "Organization";
          /** Logo representing the entity. */
          logo: ISchemaImage | string;
      })
    | (IGraphNode & {
          /** Schema.org type identifying this entity. */
          "@type": "WebSite";
          /** Reference to the author. */
          author: IReference;
          /** Reference to the publisher. */
          publisher: IReference;
          /** Actions supported by the website. */
          potentialAction: {
              /** Destination of the action. */
              target: {
                  /** URL template used for website search. */
                  urlTemplate: string;
              };
          }[];
      })
    | (IGraphNode & {
          /** Schema.org type identifying this entity. */
          "@type":
              | "WebPage"
              | "CollectionPage"
              | "ProfilePage"
              | ("WebPage" | "CollectionPage" | "ProfilePage")[];
          /** Reference to the page's main entity. */
          mainEntity?: IReference;
      })
    | (IGraphNode & {
          /** Schema.org type identifying this entity. */
          "@type": "Article";
          /** Article headline. */
          headline: string;
          /** Description of the article. */
          description?: string;
          /** Keywords associated with the article. */
          keywords?: string[];
          /** Reference to the author. */
          author: IReference;
          /** Reference to the publisher. */
          publisher: IReference;
          /** Reference to the article's containing page. */
          mainEntityOfPage: IReference;
          /** Images describing the entity. */
          image: ISchemaImage[];
          /** Original publication date. */
          datePublished: string;
          /** Last modification date. */
          dateModified: string;
      })
    | (IGraphNode & {
          /** Schema.org type identifying this entity. */
          "@type": "ItemList";
          /** Ordered entries in the list. */
          itemListElement: {
              /** One-based position in the list. */
              position: number;
              /** URL identifying the referenced resource. */
              url?: string;
              /** Resource represented by the list entry. */
              item?: {
                  /** URL of the list entry. */
                  url: string;
              };
          }[];
      })
    | (IGraphNode & {
          /** Schema.org type identifying this entity. */
          "@type": "BreadcrumbList";
          /** Ordered entries in the list. */
          itemListElement: {
              /** Resource represented by the breadcrumb. */
              item: IReference | string;
          }[];
      })
    | (IGraphNode & ISchemaImage);

export interface ISchemaGraph {
    /** Schema.org vocabulary URL. */
    "@context": string;
    /** Entities in the structured-data graph. */
    "@graph": SchemaNode[];
}

interface ILegacyIdentity {
    /** Logo representing the entity. */
    logo?: ISchemaImage[];
    /** Images describing the entity. */
    image?: ISchemaImage[];
}

export type LegacySchema = {
    /** Reference to the author. */
    author?: ILegacyIdentity;
    /** Images describing the entity. */
    image: ISchemaImage[];
    /** URL identifying the referenced resource. */
    url: string;
} & (
    | {
          /** Schema.org type identifying this entity. */
          "@type": "WebSite";
      }
    | {
          /** Schema.org type identifying this entity. */
          "@type": "Article";
          /** Article headline. */
          headline: string;
          /** Description of the article. */
          description: string;
          /** Keywords associated with the article. */
          keywords: string;
          /** Reference to the article's containing page. */
          mainEntityOfPage: IReference;
          /** Original publication date. */
          datePublished: string;
          /** Last modification date. */
          dateModified: string | null;
      }
);
