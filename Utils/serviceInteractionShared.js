const editService = require("../Database/Models/editService");

const STAFF_ROLE_IDS = ["1476293350842830979"];

const closed = "<:ClosedL:1480741211638726737><:ClosedC:1480741191405539492><:ClosedR:1480741234476716283>";
const delayed = "<:DelaysL:1480741569832157307><:DelaysC:1480741528665067696><:DelaysR:1480755138900660357>";
const open = "<:OpenL:1481018010276991037><:OpenC:1481017982174892053><:OpenR:1481018030472302853>";

const bannerUrl =
  "https://cdn.discordapp.com/attachments/1408633874459791443/1506128248969625641/Valiant_Designs_Services.png?ex=6a3163fd&is=6a30127d&hm=b059adeb7d61b86cf518ad7899ecc5aa20876e905ec91c282d6c78cec3ce5041&";
const footerImageUrl =
  "https://cdn.discordapp.com/attachments/1408633874459791443/1506128249367957504/Valiant_Designs_Embed_Footer.png?ex=6a3163fd&is=6a30127d&hm=ca124ff080888dca2d1cdd910e627eafad70a9d6df3dbf18dd161840afaf69c4&";

function isStaff(member) {
  return member.roles.cache.some((role) => STAFF_ROLE_IDS.includes(role.id));
}

async function getServiceData() {
  let data = await editService.findOne();
  if (!data) {
    data = await editService.create({
      Liveries: open,
      Clothing: open,
      Graphics: open,
      Photography: open,
      Discord: open,
    });
  }
  return data;
}

module.exports = {
  closed,
  delayed,
  open,
  bannerUrl,
  footerImageUrl,
  isStaff,
  getServiceData,
};


