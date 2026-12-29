import numberFormat from '../../../lib/plugins/helper/number_format';

describe('number_format', () => {
  it('default', () => {
    numberFormat(1234.567).should.eql('1,234.567');
  });

  it('int', () => {
    numberFormat(1234567).should.eql('1,234,567');
  });

  it('precision', () => {
    numberFormat(1234.567, {precision: false}).should.eql('1,234.567');
    numberFormat(1234.567, {precision: 0}).should.eql('1,234');
    numberFormat(1234.567, {precision: 1}).should.eql('1,234.6');
    numberFormat(1234.567, {precision: 2}).should.eql('1,234.57');
    numberFormat(1234.567, {precision: 3}).should.eql('1,234.567');
    numberFormat(1234.567, {precision: 4}).should.eql('1,234.5670');
  });

  it('precision - carry when rounding up a 9', () => {
    numberFormat(1.96, {precision: 1}).should.eql('2.0');
    numberFormat(0.95, {precision: 1}).should.eql('1.0');
    numberFormat(1.995, {precision: 2}).should.eql('2.00');
    numberFormat(1.295, {precision: 2}).should.eql('1.30');
    numberFormat(999.96, {precision: 1}).should.eql('1,000.0');
  });

  it('negative', () => {
    numberFormat(-123).should.eql('-123');
    numberFormat(-123456.78).should.eql('-123,456.78');
    numberFormat(-1234567).should.eql('-1,234,567');
    numberFormat(-1234.567, {precision: 2}).should.eql('-1,234.57');
    numberFormat(-999.96, {precision: 1}).should.eql('-1,000.0');
  });

  it('delimiter', () => {
    numberFormat(1234.567, {delimiter: ' '}).should.eql('1 234.567');
  });

  it('separator', () => {
    numberFormat(1234.567, {separator: '*'}).should.eql('1,234*567');
  });
});
