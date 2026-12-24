/* How the pages write the name of a form, in one place. data/forms.json keeps “Taegeuk Sam Jang”, because the search, links and lists that people
   have saved know the form by it. On a page the number comes first: few people here can count in Korean, and the “Il” of the first form looks like
   a Roman two. Pure: pages, scripts and tests share it. */
const NUMBER = /^taegeuk-(\d)$/;

/** “Taegeuk 3” for Taegeuk Sam Jang. Empty for other forms. */
export const numberName = (id) => (NUMBER.test(id) ? `Taegeuk ${id.match(NUMBER)[1]}` : '');

/** “Taegeuk 3 (Sam Jang)”; other forms have only their name. A name that is written so already stays as it is. */
export const titleOf = ({ id, name }) => (numberName(id) && !name.startsWith(numberName(id)) ? `${numberName(id)} (${name.replace(/^Taegeuk /, '')})` : name);
